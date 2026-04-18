import crypto from "crypto";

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

export async function deleteFromCloudinaryByUrl(url: string): Promise<boolean> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!;
  const apiKey = process.env.CLOUDINARY_API_KEY!;
  const apiSecret = process.env.CLOUDINARY_API_SECRET!;

  // 1. Extract public_id (with folder path)
  function extractPublicId(cloudinaryUrl: string): string {
    const urlObj = new URL(cloudinaryUrl);

    // Example path:
    // /dlhp1vm7x/image/upload/v1755808623/products/m66ylmdf7tnklczjhlfp.png
    const parts = urlObj.pathname.split("/");

    // Remove first parts: ['', 'dlhp1vm7x', 'image', 'upload', 'v1234567890']
    const relevantParts = parts.slice(4); // keeps ['products', 'm66ylmdf7tnklczjhlfp.png']

    // Join back, remove extension
    const filename = relevantParts.join("/"); // products/m66ylmdf7tnklczjhlfp.png
    return filename.replace(/\.[^/.]+$/, ""); // products/m66ylmdf7tnklczjhlfp
  }

  const publicId = extractPublicId(url);

  // 2. Create signature
  const timestamp = Math.round(new Date().getTime() / 1000);
  const signature = crypto
    .createHash("sha1")
    .update(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`)
    .digest("hex");

  // 3. Prepare form data
  const formData = new URLSearchParams();
  formData.append("public_id", publicId);
  formData.append("api_key", apiKey);
  formData.append("timestamp", timestamp.toString());
  formData.append("signature", signature);

  // 4. Call Cloudinary destroy API
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
    {
      method: "POST",
      body: formData,
    }
  );

  const data = await response.json();
  return data.result === "ok";
}
