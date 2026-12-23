import { Platform } from 'react-native';

const UPLOAD_TIMEOUT_MS = 60000;

// Resolves to the hosted URL; throws if the photo could not be uploaded.
export default async function uploadPhoto(fileUri) {
    const data = new FormData();
    const uriParts = fileUri.split('.');
    const fileType = uriParts[uriParts.length - 1];

    data.append('file', {
        uri: Platform.OS === 'android' ? fileUri : fileUri.replace('file://', ''),
        type: `image/${fileType === 'png' ? 'png' : 'jpeg'}`,
        name: `profile_pic.${fileType}`,
    });
    data.append('upload_preset', 'RealState_AGAZ');
    data.append('cloud_name', 'djibo67mg');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);
    try {
        const response = await fetch('https://api.cloudinary.com/v1_1/djibo67mg/image/upload', {
            method: 'POST',
            body: data,
            signal: controller.signal,
        });
        const body = await response.json();
        if (!response.ok || !body.secure_url) throw new Error('Upload rejected');
        return body.secure_url;
    } finally {
        clearTimeout(timer);
    }
}
