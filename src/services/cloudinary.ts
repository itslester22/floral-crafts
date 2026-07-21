/**
 * Uploads an image to Cloudinary if configuration is available,
 * otherwise falls back to a base64 Data URL or mock image URL so that
 * client-side upload works immediately and persists across page reloads in localStorage.
 */
export async function uploadImage(file: File): Promise<string> {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (cloudName && uploadPreset) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', uploadPreset);

      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Cloudinary upload failed: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.secure_url) {
        return data.secure_url;
      }
    } catch (error) {
      console.warn("Cloudinary upload failed, falling back to base64 data URL", error);
    }
  }

  // Fallback: Convert file to Base64 so it can be persisted in localStorage
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to convert file to Base64 data URL"));
      }
    };
    reader.onerror = () => {
      reject(reader.error || new Error("Error reading file"));
    };
    reader.readAsDataURL(file);
  });
}
