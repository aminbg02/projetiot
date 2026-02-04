import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../core/services/data.service';
import { CloudinaryService } from '../../core/services/cloudinary.service';
import { Router } from '@angular/router';

@Component({
    selector: 'app-admin-dashboard',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './admin-dashboard.html',
    styleUrls: ['./admin-dashboard.css']
})
export class AdminDashboard {
    activeTab: 'teacher' | 'student' = 'teacher';
    isLoading = false;
    successMessage = '';
    errorMessage = '';

    teacherData = { CIN: '', nom: '' };
    studentData = { CIN: '', nom: '', classe: '', image: '' };
    additionalImages: File[] = [];

    constructor(private dataService: DataService, private cloudinaryService: CloudinaryService, private router: Router) { }

    switchTab(tab: 'teacher' | 'student') {
        this.activeTab = tab;
        this.errorMessage = '';
        this.successMessage = '';
    }

    onFileSelected(event: any, type: 'teacher' | 'student') {
        const file = event.target.files[0];
        if (file) {
            this.compressImage(file).then(base64 => {
                if (type === 'student') {
                    this.studentData.image = base64;
                }
            }).catch(err => {
                this.errorMessage = 'Error processing image';
                console.error(err);
            });
        }
    }

    onAdditionalFilesSelected(event: any) {
        if (event.target.files) {
            this.additionalImages = Array.from(event.target.files);
        }
    }

    compressImage(file: File): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (readerEvent: any) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;
                    const maxSize = 800;

                    if (width > height) {
                        if (width > maxSize) {
                            height *= maxSize / width;
                            width = maxSize;
                        }
                    } else {
                        if (height > maxSize) {
                            width *= maxSize / height;
                            height = maxSize;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                        ctx.drawImage(img, 0, 0, width, height);
                        resolve(canvas.toDataURL('image/jpeg', 0.7)); // Compression quality 0.7
                    } else {
                        reject(new Error('Canvas context is null'));
                    }
                };
                img.onerror = reject;
                img.src = readerEvent.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    logout() {
        this.router.navigate(['/login']);
    }

    addTeacher() {
        const cinVal = this.teacherData.CIN?.trim();
        const nomVal = this.teacherData.nom?.trim();

        if (!cinVal || !nomVal) {
            this.errorMessage = "Please fill all fields";
            return;
        }
        this.isLoading = true;
        const payload = {
            CIN: cinVal,
            nom: nomVal,
            matiere: '' // Setting empty matiere as default
        };
        this.dataService.addTeacher(payload).subscribe({
            next: () => {
                this.successMessage = 'Teacher added successfully!';
                this.teacherData = { CIN: '', nom: '' };
                this.isLoading = false;
            },
            error: (err) => {
                this.errorMessage = 'Failed to add teacher.';
                console.error(err);
                this.isLoading = false;
            }
        });
    }

    addStudent() {
        const cinVal = this.studentData.CIN?.trim();
        const nomVal = this.studentData.nom?.trim();
        const classeVal = this.studentData.classe?.trim();

        if (!cinVal || !nomVal || !classeVal) {
            this.errorMessage = "Please fill all fields";
            return;
        }
        this.isLoading = true;
        const payload = {
            CIN: cinVal,
            nom: nomVal,
            classe: classeVal,
            image: this.studentData.image
        };
        this.dataService.addStudent(payload).subscribe({
            next: () => {
                // 2. Upload additional images to Cloudinary
                if (this.additionalImages.length > 0) {
                    this.uploadAdditionalImages(cinVal);
                } else {
                    this.finishStudentAdd();
                }
            },
            error: (err) => {
                this.errorMessage = 'Failed to add student.';
                console.error(err);
                this.isLoading = false;
            }
        });
    }

    uploadAdditionalImages(cin: string) {
        let uploadedCount = 0;
        let errorCount = 0;
        const total = this.additionalImages.length;

        this.additionalImages.forEach(file => {
            this.cloudinaryService.uploadImage(file, cin).subscribe({
                next: (res) => {
                    uploadedCount++;
                    if (uploadedCount + errorCount === total) {
                        this.finishStudentAdd(errorCount > 0);
                    }
                },
                error: (err) => {
                    console.error('Cloudinary upload error', err);
                    errorCount++;
                    if (uploadedCount + errorCount === total) {
                        this.finishStudentAdd(true);
                    }
                }
            });
        });
    }

    finishStudentAdd(hasErrors: boolean = false) {
        this.isLoading = false;
        if (hasErrors) {
            this.successMessage = 'Student added with profile picture, but some additional images failed to upload.';
        } else {
            this.successMessage = 'Student and all images added successfully!';
        }
        this.studentData = { CIN: '', nom: '', classe: '', image: '' };
        this.additionalImages = [];
    }
}
