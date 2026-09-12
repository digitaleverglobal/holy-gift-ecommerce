import {
  encryptApiSecret,
  decryptApiSecret,
} from "@/features/admin/api-settings/server/apiSecretEncryption";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { ApiSecretModel } from "@/features/admin/api-settings/schema/apiSecret.schema";
import {
  generateApiSecret,
  requireSuperAdmin,
} from "@/features/admin/api-settings/server/apiSecretCrypto";

export async function POST() {
  try {
    const session = await getServerAuthSession();
    requireSuperAdmin(session?.user?.role);
    await connectToDatabase();
    const { secret, secretHash } = generateApiSecret();
    const preview = `hg_********${secret.slice(-4)}`;
    const record = await ApiSecretModel.create({
      secretHash,
      encryptedSecret: encryptApiSecret(secret),
      preview,
      createdBy: session!.user._id,
    });
    const response = createSuccessResponse(
      {
        secret,
        _id: String(record._id),
        preview,
        createdAt: record.createdAt,
        canReveal: true,
      },
      201,
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET() {
  try {
    const session = await getServerAuthSession();
    requireSuperAdmin(session?.user?.role);
    await connectToDatabase();
    const secrets = await ApiSecretModel.find({})
      .select("_id preview createdAt +encryptedSecret")
      .sort({ createdAt: -1, _id: -1 })
      .lean();
    const response = createSuccessResponse({
      secrets: secrets.map((record) => {
        let lastFour = record.preview?.slice(-4);
        if (!lastFour && record.encryptedSecret) {
          try {
            lastFour = decryptApiSecret(record.encryptedSecret).slice(-4);
          } catch {
            /* Keep the list available if an older encryption key is unavailable. */
          }
        }
        return {
          _id: String(record._id),
          preview: lastFour ? `hg_********${lastFour}` : undefined,
          createdAt: record.createdAt,
          canReveal: Boolean(record.encryptedSecret),
        };
      }),
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
