// app/api/admin/incomplete-orders/status/route.ts
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";
import { NextRequest } from 'next/server';
import { getServerAuthSession } from '@/lib/authOptions';
import { AuthorizationError, BadRequestError } from '@/lib/errors/custom-errors';
import { createSuccessResponse, handleApiError } from '@/lib/errors/error-handler';
import { validateRequestBody } from '@/utils/validation';
import { connectToDatabase } from '@/database/db';
import { IncompleteOrderModel } from '@/features/admin/orders/schema/incompleteOrderSchema';
import { StatusCodes } from 'http-status-codes';
import z from 'zod';
import { incompleteOrderStatusEnums } from '@/features/admin/order-management/incomplete-order/utils/constants';

// Create a proper type from your enum
type IncompleteOrderStatus = typeof incompleteOrderStatusEnums[number];

const updateStatusSchema = z.object({
  id: z.string().min(1, "Incomplete order ID is required"),
  status: z.enum(incompleteOrderStatusEnums as [string, ...string[]]),
});

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();
    
    const { id, status } = await validateRequestBody(request, updateStatusSchema);

    const statusPermission = {
      hold: PERMISSIONS.INCOMPLETE_ORDER.HOLD,
      not_respond: PERMISSIONS.INCOMPLETE_ORDER.NOT_RESPOND,
      delete: PERMISSIONS.INCOMPLETE_ORDER.DELETE_ORDER,
      confirm: PERMISSIONS.INCOMPLETE_ORDER.CONFIRM_ORDER,
    }[status as string];
    const missing = await missingPermissions([
      statusPermission ?? PERMISSIONS.INCOMPLETE_ORDER.VIEW,
    ]);
    if (missing.length > 0) {
      throw new AuthorizationError(permissionDeniedMessage(missing));
    }
    // Validate incomplete order exists
    const incompleteOrder = await IncompleteOrderModel.findById(id);
    if (!incompleteOrder) {
      throw new BadRequestError("Incomplete order not found");
    }

    // No type assertion needed now - types are aligned
    incompleteOrder.status = status as any;
console.log(incompleteOrder);
    await incompleteOrder.save();
console.log(`object`);
    return createSuccessResponse(
      {
        message: "Incomplete order status updated successfully",
        order: incompleteOrder,
      },
      StatusCodes.OK
    );

  } catch (error) {
    return handleApiError(error);
  }
}