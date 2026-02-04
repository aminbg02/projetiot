import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class CloudinaryService {
    private cloudName = environment.cloudinary.cloudName;
    private apiKey = environment.cloudinary.apiKey;
    private apiSecret = environment.cloudinary.apiSecret;

    constructor(private http: HttpClient) { }

    uploadImage(file: File, folder: string): Observable<any> {
        const timestamp = Math.round((new Date()).getTime() / 1000);

        // Parameters to sign (must be alphabetical)
        const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
        const stringToSign = `${paramsToSign}${this.apiSecret}`;

        return from(this.generateSignature(stringToSign)).pipe(
            switchMap(signature => {
                const formData = new FormData();
                formData.append('file', file);
                formData.append('api_key', this.apiKey);
                formData.append('timestamp', timestamp.toString());
                formData.append('folder', folder);
                formData.append('signature', signature);

                return this.http.post(
                    `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`,
                    formData
                );
            })
        );
    }

    private async generateSignature(str: string): Promise<string> {
        const msgBuffer = new TextEncoder().encode(str);
        const hashBuffer = await crypto.subtle.digest('SHA-1', msgBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        return hashHex;
    }
}
