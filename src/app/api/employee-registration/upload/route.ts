import { NextResponse } from "next/server";
import { uploadToSpaces } from "@/lib/uploadToCloud";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_CV_SIZE = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const ALLOWED_CV_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const kind = formData.get("kind") === "cv" ? "cv" : "image";

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          message: `Please select a ${kind === "cv" ? "CV" : "photo"} to upload`,
        },
        { status: 400 },
      );
    }

    const allowedTypes = kind === "cv" ? ALLOWED_CV_TYPES : ALLOWED_IMAGE_TYPES;
    const maxSize = kind === "cv" ? MAX_CV_SIZE : MAX_IMAGE_SIZE;

    if (!allowedTypes.has(file.type)) {
      return NextResponse.json(
        {
          message:
            kind === "cv"
              ? "Only PDF, DOC, and DOCX files are allowed"
              : "Only JPG, PNG, WebP, and GIF images are allowed",
        },
        { status: 400 },
      );
    }

    if (file.size > maxSize) {
      return NextResponse.json(
        {
          message:
            kind === "cv"
              ? "CV file size must be less than 10MB"
              : "Image size must be less than 5MB",
        },
        { status: 400 },
      );
    }

    const uploadResult = await uploadToSpaces({
      file,
      folderName:
        kind === "cv"
          ? "employee-requests/cvs"
          : "employee-requests/profile-images",
    });

    if (!uploadResult.success || !uploadResult.url) {
      console.error("Employee image upload failed:", uploadResult.error);
      return NextResponse.json(
        { message: "Image upload failed. Please try again." },
        { status: 500 },
      );
    }

    return NextResponse.json({ url: uploadResult.url });
  } catch (error) {
    console.error("Employee image upload failed:", error);
    return NextResponse.json(
      { message: "Image upload failed. Please try again." },
      { status: 500 },
    );
  }
}
