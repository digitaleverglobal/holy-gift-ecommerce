import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  ObjectCannedACL,
} from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from "uuid";

// DigitalOcean Spaces configuration
const SPACE_NAME = process.env.DO_SPACE_NAME || "HolyGift";
const REGION = process.env.DO_REGION || "nyc3";
const ENDPOINT = `https://${REGION}.digitaloceanspaces.com`;
// Optional CDN endpoint (sanitize to avoid invisible/control characters)
const RAW_CDN_ENDPOINT = process.env.NEXT_PUBLIC_BUCKET_URL || "";
const CDN_ENDPOINT = RAW_CDN_ENDPOINT.replace(
  /^[\u0000-\u001F\u007F]+|[\u0000-\u001F\u007F]+$/g,
  ""
)
  .trim()
  .replace(/\/+$/, "");

// Initialize S3 Client for DigitalOcean Spaces
const s3Client = new S3Client({
  endpoint: ENDPOINT,
  region: REGION,
  credentials: {
    accessKeyId: process.env.DO_SPACES_KEY!,
    secretAccessKey: process.env.DO_SPACES_SECRET!,
  },
});

interface UploadOptions {
  file: File | Buffer;
  folderName?: string;
  fileName?: string;
  makePublic?: boolean;
}

interface UploadResult {
  success: boolean;
  url?: string;
  relativePath?: string;
  key?: string;
  error?: string;
}

/**
 * Upload a file to DigitalOcean Spaces
 * @param options - Upload options including file, folder name, and custom file name
 * @returns Promise with upload result containing the relative path
 */
export async function uploadToSpaces(
  options: UploadOptions
): Promise<UploadResult> {
  try {
    const {
      file,
      folderName = "uploads",
      fileName,
      makePublic = true,
    } = options;

    // Generate unique filename if not provided
    let finalFileName: string;

    if (file instanceof File) {
      const fileExtension = file.name.split(".").pop();
      finalFileName = fileName || `${uuidv4()}.${fileExtension}`;
    } else {
      finalFileName = fileName || `${uuidv4()}`;
    }

    // Construct the key (path) in the bucket
    const key = folderName ? `${folderName}/${finalFileName}` : finalFileName;

    // Get file buffer
    let fileBuffer: Buffer;
    let contentType: string;

    if (file instanceof File) {
      fileBuffer = Buffer.from(await file.arrayBuffer());
      contentType = file.type || "application/octet-stream";
    } else {
      fileBuffer = file;
      contentType = "application/octet-stream";
    }

    // Upload parameters
    const uploadParams = {
      Bucket: SPACE_NAME,
      Key: key,
      Body: fileBuffer,
      ACL: makePublic ? ObjectCannedACL.public_read : ObjectCannedACL.private,
      ContentType: contentType,
    };

    // Upload to Spaces
    const command = new PutObjectCommand(uploadParams);
    await s3Client.send(command);

    // Construct full URL (for reference only)
    const fullUrl = CDN_ENDPOINT
      ? `${CDN_ENDPOINT}/${key}`
      : `https://${SPACE_NAME}.${REGION}.digitaloceanspaces.com/${key}`;

    // Return relative path for database storage
    const relativePath = `/${key}`;

    return {
      success: true,
      url: fullUrl,
      relativePath: relativePath,
      key: key,
    };
  } catch (error) {
    console.error("Error uploading to DigitalOcean Spaces:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

/**
 * Upload multiple files to DigitalOcean Spaces
 * @param files - Array of files to upload
 * @param folderName - Optional folder name for organization
 * @returns Promise with array of upload results
 */
export async function uploadMultipleToSpaces(
  files: File[] | Buffer[],
  folderName?: string
): Promise<UploadResult[]> {
  const uploadPromises = files.map((file) =>
    uploadToSpaces({ file, folderName })
  );

  return Promise.all(uploadPromises);
}

/**
 * Delete a file from DigitalOcean Spaces
 * @param relativePath - Relative path of the file (e.g., "/support/abc.png")
 * @returns Promise with deletion result
 */
export async function deleteFromSpaces(
  relativePath: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Remove leading slash if present
    const key = relativePath.startsWith("/")
      ? relativePath.substring(1)
      : relativePath;

    const deleteParams = {
      Bucket: SPACE_NAME,
      Key: key,
    };

    const command = new DeleteObjectCommand(deleteParams);
    await s3Client.send(command);

    return { success: true };
  } catch (error) {
    console.error("Error deleting from DigitalOcean Spaces:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

/**
 * Get full URL from relative path
 * @param relativePath - Relative path from database
 * @returns Full URL to access the file
 */
export function getFullUrl(relativePath: string): string {
  if (!relativePath) return "";

  // Remove leading slash if present
  // const key = relativePath.startsWith("/")
  //   ? relativePath.substring(1)
  //   : relativePath;

  return CDN_ENDPOINT
    ? `${CDN_ENDPOINT}${relativePath}`
    : `https://${SPACE_NAME}.${REGION}.digitaloceanspaces.com${relativePath}`;
}
