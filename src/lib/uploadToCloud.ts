import {
  S3Client,
  PutObjectCommand,
  ObjectCannedACL,
} from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from "uuid";

// DigitalOcean Spaces configuration
const SPACE_NAME = "HolyGift"; // Replace with your actual space name
const REGION = "nyc3"; // Replace with your region (e.g., nyc3, sfo3, sgp1, etc.)
const ENDPOINT = `https://${REGION}.digitaloceanspaces.com`;

// Initialize S3 Client for DigitalOcean Spaces
const s3Client = new S3Client({
  endpoint: ENDPOINT,
  region: REGION,
  credentials: {
    accessKeyId: "DO0078B6PJMZKYCPAR76",
    secretAccessKey: "QKfogZWk4EJcaGqdRTya+ZofVszEQx1qruCjs1qy2SE",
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
  key?: string;
  error?: string;
}

/**
 * Upload a file to DigitalOcean Spaces
 * @param options - Upload options including file, folder name, and custom file name
 * @returns Promise with upload result containing the public URL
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

    // Construct public URL
    const publicUrl = `https://${SPACE_NAME}.${REGION}.digitaloceanspaces.com/${key}`;

    return {
      success: true,
      url: publicUrl,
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

// Example usage in a Next.js API route or Express handler:
/*
// Next.js API Route Example
export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get('file') as File;
  
  if (!file) {
    return Response.json({ error: 'No file provided' }, { status: 400 });
  }

  const result = await uploadToSpaces({
    file,
    folderName: 'user-uploads',
  });

  if (result.success) {
    return Response.json({ url: result.url });
  } else {
    return Response.json({ error: result.error }, { status: 500 });
  }
}

// Express.js Example (with multer)
import multer from 'multer';
const upload = multer({ storage: multer.memoryStorage() });

app.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file provided' });
  }

  const result = await uploadToSpaces({
    file: req.file.buffer,
    folderName: 'user-uploads',
    fileName: req.file.originalname,
  });

  if (result.success) {
    res.json({ url: result.url });
  } else {
    res.status(500).json({ error: result.error });
  }
});
*/
