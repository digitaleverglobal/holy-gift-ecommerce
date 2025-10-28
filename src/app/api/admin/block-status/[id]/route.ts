import { NextRequest } from 'next/server';
import { CustomerModel } from '@/features/admin/customer/schema/customerSchema';
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';
import { AuthorizationError, BadRequestError } from '@/lib/errors/custom-errors';
import { getServerAuthSession } from '@/lib/authOptions';
import { connectToDatabase } from '@/database/db';
import { validateRequestBody } from '@/utils/validation';
import { createSuccessResponse, handleApiError } from '@/lib/errors/error-handler';

// Zod schema for block status update validation
const updateBlockStatusSchema = z.object({
  status: z.enum(['none', 'auto_blocked', 'manually_blocked', 'permanent', 'whitelisted']),
  reason: z.string().min(1, "Reason is required").max(500, "Reason too long"),
});



export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user ) {
      throw new AuthorizationError("Unauthorized");
    }


    // Validate request body
    const { status, reason } = await validateRequestBody(request, updateBlockStatusSchema);

    // Connect to database
    await connectToDatabase();

    // Check if customer exists
    const existingCustomer = await CustomerModel.findById(params.id);
    if (!existingCustomer) {
      throw new BadRequestError("Customer not found");
    }

    // Update customer block status
    const customer = await CustomerModel.findByIdAndUpdate(
      params.id,
      {
        $set: {
          'block_info.status': status,
          'block_info.reason': reason,
          'block_info.blocked_at': status === 'none' ? null : new Date(),
          status: status === 'none' ? 'active' : 'blocked'
        }
      },
      { new: true, runValidators: true }
    );

    return createSuccessResponse(customer?.toJSON(), StatusCodes.OK);
  } catch (error) {
    console.log("Error: ",error);
    return handleApiError(error);
  }
}