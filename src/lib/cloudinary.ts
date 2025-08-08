// export async function uploadToCloudinary(file: File): Promise<string> {
//   // You need to set these environment variables in your .env.local file
//   const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
//   const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

//   if (!cloudName || !uploadPreset) {
//     throw new Error(
//       "Cloudinary configuration is missing. Please set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET environment variables."
//     );
//   }

//   const formData = new FormData();
//   formData.append("file", file);
//   formData.append("upload_preset", uploadPreset);
//   formData.append("folder", "categories"); // Optional: organize uploads in folders

//   try {
//     const response = await fetch(
//       `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
//       {
//         method: "POST",
//         body: formData,
//       }
//     );

//     if (!response.ok) {
//       throw new Error(`Upload failed: ${response.statusText}`);
//     }

//     const data = await response.json();

//     if (data.error) {
//       throw new Error(data.error.message);
//     }

//     return data.secure_url;
//   } catch (error) {
//     console.error("Cloudinary upload error:", error);
//     throw new Error("Failed to upload image to Cloudinary");
//   }
// }

// // Alternative function for uploading with additional options
// export async function uploadToCloudinaryWithOptions(
//   file: File,
//   options: {
//     folder?: string;
//     transformation?: string;
//     tags?: string[];
//   } = {}
// ): Promise<{
//   url: string;
//   publicId: string;
//   width: number;
//   height: number;
// }> {
//   const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
//   const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

//   if (!cloudName || !uploadPreset) {
//     throw new Error("Cloudinary configuration is missing");
//   }

//   const formData = new FormData();
//   formData.append("file", file);
//   formData.append("upload_preset", uploadPreset);

//   if (options.folder) {
//     formData.append("folder", options.folder);
//   }

//   if (options.tags) {
//     formData.append("tags", options.tags.join(","));
//   }

//   try {
//     const response = await fetch(
//       `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
//       {
//         method: "POST",
//         body: formData,
//       }
//     );

//     if (!response.ok) {
//       throw new Error(`Upload failed: ${response.statusText}`);
//     }

//     const data = await response.json();

//     if (data.error) {
//       throw new Error(data.error.message);
//     }

//     return {
//       url: data.secure_url,
//       publicId: data.public_id,
//       width: data.width,
//       height: data.height,
//     };
//   } catch (error) {
//     console.error("Cloudinary upload error:", error);
//     throw new Error("Failed to upload image to Cloudinary");
//   }
// }
export const uploadToCloudinary = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append(
    "upload_preset",
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "your_upload_preset"
  );

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error("Failed to upload image");
  }

  const data = await response.json();
  return data.secure_url;
};
