<<<<<<< HEAD
"use server";
import { env } from "@/config";
import {
  PutObjectCommand,
  DeleteObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: env.AWS_REGION!,
  credentials: {
    accessKeyId: env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
  },
});
export async function uploadS3Asset(formData: FormData) {
  const file = formData.get("file") as File;
  const folderName = formData.get("folderName") as string;
  const fileName = formData.get("fileName") as string;
  if (!file) {
    return { error: "No file uploaded" };
  }

  const fileBuffer = await file.arrayBuffer();
  const fileKey = `${folderName}/${fileName}`;

  try {
    await s3.send(
      new PutObjectCommand({
        Bucket: env.AWS_S3_BUCKET_NAME!,
        Key: fileKey,
        Body: Buffer.from(fileBuffer),
        ContentType: file.type,
        ContentDisposition: "attachment",
      }),
    );
    const fileUrl = `https://${env.AWS_S3_BUCKET_NAME}.s3.${env.AWS_S3_BUCKET_REGION}.amazonaws.com/${fileKey}`;
    return { fileUrl };
  } catch (error) {
    console.error("Upload error:", error);
    return { error: "Failed to upload file" };
  }
}
export async function updateS3Asset(formData: FormData) {
  const file = formData.get("file") as File;
  const folderName = formData.get("folderName") as string;
  const oldFileName = formData.get("oldFileName") as string;
  const fileName = formData.get("fileName") as string;
  if (!file) {
    return { error: "No file uploaded" };
  }

  const fileBuffer = await file.arrayBuffer();
  const fileKey = `${folderName}/${fileName}`;
  const oldFileKey = `${folderName}/${oldFileName}`;
  try {
    if (oldFileName) {
      await s3.send(
        new DeleteObjectCommand({
          Bucket: env.AWS_S3_BUCKET_NAME!,
          Key: oldFileKey,
        }),
      );
    }
    await s3.send(
      new PutObjectCommand({
        Bucket: env.AWS_S3_BUCKET_NAME!,
        Key: fileKey,
        Body: Buffer.from(fileBuffer),
        ContentType: file.type,
      }),
    );
    const fileUrl = `https://${env.AWS_S3_BUCKET_NAME}.s3.${env.AWS_S3_BUCKET_REGION}.amazonaws.com/${fileKey}`;
    return { fileUrl };
  } catch (error) {
    console.error("Upload error:", error);
    return { error: "Failed to upload file" };
  }
}

export async function deleteS3Asset(fileKey: string) {
  try {
    await s3.send(
      new DeleteObjectCommand({
        Bucket: env.AWS_S3_BUCKET_NAME!,
        Key: fileKey,
      }),
    );
    return { success: true };
  } catch (error) {
    console.error("Delete error:", error);
    return { error: "Failed to delete file" };
  }
}
=======
"use server";
import { env } from "@/config";
import {
  PutObjectCommand,
  DeleteObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: env.AWS_REGION!,
  credentials: {
    accessKeyId: env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
  },
});
export async function uploadS3Asset(formData: FormData) {
  const file = formData.get("file") as File;
  const folderName = formData.get("folderName") as string;
  const fileName = formData.get("fileName") as string;
  if (!file) {
    return { error: "No file uploaded" };
  }

  const fileBuffer = await file.arrayBuffer();
  const fileKey = `${folderName}/${fileName}`;

  try {
    await s3.send(
      new PutObjectCommand({
        Bucket: env.AWS_S3_BUCKET_NAME!,
        Key: fileKey,
        Body: Buffer.from(fileBuffer),
        ContentType: file.type,
        ContentDisposition: "attachment",
      }),
    );
    const fileUrl = `https://${env.AWS_S3_BUCKET_NAME}.s3.${env.AWS_S3_BUCKET_REGION}.amazonaws.com/${fileKey}`;
    return { fileUrl };
  } catch (error) {
    console.error("Upload error:", error);
    return { error: "Failed to upload file" };
  }
}
export async function updateS3Asset(formData: FormData) {
  const file = formData.get("file") as File;
  const folderName = formData.get("folderName") as string;
  const oldFileName = formData.get("oldFileName") as string;
  const fileName = formData.get("fileName") as string;
  if (!file) {
    return { error: "No file uploaded" };
  }

  const fileBuffer = await file.arrayBuffer();
  const fileKey = `${folderName}/${fileName}`;
  const oldFileKey = `${folderName}/${oldFileName}`;
  try {
    if (oldFileName) {
      await s3.send(
        new DeleteObjectCommand({
          Bucket: env.AWS_S3_BUCKET_NAME!,
          Key: oldFileKey,
        }),
      );
    }
    await s3.send(
      new PutObjectCommand({
        Bucket: env.AWS_S3_BUCKET_NAME!,
        Key: fileKey,
        Body: Buffer.from(fileBuffer),
        ContentType: file.type,
      }),
    );
    const fileUrl = `https://${env.AWS_S3_BUCKET_NAME}.s3.${env.AWS_S3_BUCKET_REGION}.amazonaws.com/${fileKey}`;
    return { fileUrl };
  } catch (error) {
    console.error("Upload error:", error);
    return { error: "Failed to upload file" };
  }
}

export async function deleteS3Asset(fileKey: string) {
  try {
    await s3.send(
      new DeleteObjectCommand({
        Bucket: env.AWS_S3_BUCKET_NAME!,
        Key: fileKey,
      }),
    );
    return { success: true };
  } catch (error) {
    console.error("Delete error:", error);
    return { error: "Failed to delete file" };
  }
}
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
