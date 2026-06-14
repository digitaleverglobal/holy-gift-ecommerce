import type { NextRequest } from "next/server";
import { handleApiError } from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { uploadVoiceToEchoReach } from "@/features/admin/ivr/lib/echoReachService";
import { EchoReachSettingsModel } from "@/features/admin/ivr/schema/echoReachSettings.schema";

/**
 * POST /api/admin/ivr/echoreach/voice/upload
 * Upload a voice file to EchoReach Voice Studio.
 * If setAsGlobal=true in FormData, also saves voice_id as the global voice.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    await connectToDatabase();

    const formData = await request.formData();
    const title = formData.get("title") as string;
    const file = formData.get("voice_file") as File | null;
    const setAsGlobal = formData.get("set_as_global") === "true";

    if (!title || !file) {
      return Response.json(
        { success: false, error: { message: "title and voice_file are required" } },
        { status: 400 }
      );
    }

    const allowedTypes = ["audio/wav", "audio/x-wav"];
    if (!allowedTypes.includes(file.type)) {
      return Response.json(
        { success: false, error: { message: "EchoReach only accepts .wav files (audio/wav). Please upload a WAV file." } },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadVoiceToEchoReach(buffer, file.name, title, file.type);

    // Ensure voice_file is a full URL - EchoReach may return relative path
    const fullVoiceUrl = result.voice_file.startsWith("http")
      ? result.voice_file
      : `https://echoreach.sslwireless.com/storage/${result.voice_file.replace(/^\//, "")}`;

    // Override the voice_file with full URL
    result.voice_file = fullVoiceUrl;

    // Optionally set as global voice
    if (setAsGlobal) {
      const settings = await EchoReachSettingsModel.getCurrentSettings();
      await EchoReachSettingsModel.findByIdAndUpdate(settings._id, {
        global_voice_id: result.id,
        global_voice_title: result.title,
        global_voice_file_url: result.voice_file,
      });
    }

    return Response.json({
      success: true,
      data: result,
      message: "Voice uploaded successfully.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
