import { CustomerModel } from '@/features/admin/customer/schema/customerSchema';
import { connectToDatabase } from '@/database/db';

export async function autoUnblockCustomers() {
  try {
    await connectToDatabase();
    
    // Find auto-blocked customers where block time + 10 hours has passed
    const tenHoursAgo = new Date(Date.now() - 10 * 60 * 60 * 1000);
    
    const result = await CustomerModel.updateMany(
      {
        'block_info.status': 'auto_blocked',
        'block_info.blocked_at': { $lte: tenHoursAgo }
      },
      {
        $set: {
          'block_info.status': 'none',
          'block_info.reason': '',
          'block_info.blocked_at': null,
          'status': 'active'
        }
      }
    );
    
    console.log(`Auto-unblocked ${result.modifiedCount} customers`);
    return result.modifiedCount;
  } catch (error) {
    console.error('Auto-unblock error:', error);
    return 0;
  }
}