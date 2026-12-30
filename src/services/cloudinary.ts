/**
 * Uploads an image or video to Cloudinary if unsigned upload configuration is available,
 * otherwise falls back to a Base64 Data URL (for images and small videos) or an object URL
 * so client-side uploads work seamlessly in zero-config demo mode.
 */
export async function uploadMedia(file: File, isVideo = false): Promise<string> {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (cloudName && uploadPreset) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', uploadPreset);

      const resourceType = isVideo ? 'video' : 'image';
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error(`Cloudinary upload failed: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.secure_url) {
        return data.secure_url;
      }
    } catch (error) {
      console.warn('Cloudinary upload failed, falling back to local preview', error);
    }
  }

  // Large videos exceed localStorage limits — use a session object URL
  if (isVideo && file.size > 4 * 1024 * 1024) {
    return URL.createObjectURL(file);
  }

  // Fallback: Convert file to Base64 so it persists in localStorage
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert file to Base64 data URL'));
      }
    };
    reader.onerror = () => {
      reject(reader.error || new Error('Error reading file'));
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadImage(file: File): Promise<string> {
  return uploadMedia(file, false);
}
