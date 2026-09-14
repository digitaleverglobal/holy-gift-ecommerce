import { decryptApiSecret } from "@/features/admin/api-settings/server/apiSecretEncryption";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { NotFoundError, ValidationError } from "@/lib/errors/custom-errors";
import { ApiSecretModel } from "@/features/admin/api-settings/schema/apiSecret.schema";
import { requireSuperAdmin } from "@/features/admin/api-settings/server/apiSecretCrypto";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerAuthSession();
    requireSuperAdmin(session?.user?.role);
    const { id } = await params;
    if (!/^[a-f0-9]{24}$/i.test(id))
      throw new ValidationError("Invalid API secret ID");
    await connectToDatabase();
    const result = await ApiSecretModel.deleteOne({ _id: id });
    if (!result.deletedCount) throw new NotFoundError("API secret not found");
    const response = createSuccessResponse({ deleted: true });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerAuthSession();
    requireSuperAdmin(session?.user?.role);
    const { id } = await params;
    if (!/^[a-f0-9]{24}$/i.test(id))
      throw new ValidationError("Invalid API secret ID");
    await connectToDatabase();
    const record = await ApiSecretModel.findById(id)
      .select("+encryptedSecret")
      .lean<{ encryptedSecret?: string }>();
    if (!record) throw new NotFoundError("API secret not found");
    if (!record.encryptedSecret)
      throw new NotFoundError(
        "This older secret cannot be recovered. Generate a new secret.",
      );
    const response = createSuccessResponse({
      secret: decryptApiSecret(record.encryptedSecret),
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
