# MasterAdmin Role & Safe Mode Implementation

## Context

**Problem**: When employee login PCs are stolen from office, unauthorized users can export order and customer data through admin panels.

**Solution**: Introduced a new "MasterAdmin" role superior to SuperAdmin, with a "Safe Mode" feature that blocks all GET API data retrieval when activated.

---

## ✅ Completed Implementation

### Phase 1: Database Schema & Role Updates

#### 1.1 Admin Schema Updated
**File**: `src/features/admin/admins/schema/admin.schema.ts`

Added `"masteradmin"` to role enum:
```typescript
role: {
  type: String,
  enum: {
    values: ["admin", "superadmin", "masteradmin"],
    message: "Role must be either admin, superadmin, or masteradmin",
  },
  default: "admin",
}
```

#### 1.2 SecuritySettings Schema Created
**File**: `src/features/admin/security-settings/schema/securitySettings.schema.ts`

```typescript
{
  safeMode: Boolean (default: false),
  updatedBy: ObjectId (ref: "Admins"),
  timestamps: true
}
```
- Singleton pattern (only one document exists)

### Phase 2: Authentication & Authorization Updates

#### 2.1 Middleware Updated
**File**: `src/middleware.ts`
- All role checks now include: `"admin" || "superadmin" || "masteradmin"`

#### 2.2 Permission Hooks Updated
**Files**: 
- `src/hook/useHasPermission.ts` - Masteradmin bypass added
- `src/app/api/admin/permissions/user-permissions/route.ts` - Masteradmin gets all permissions
- `src/lib/permissions/server.ts` - Masteradmin bypass added

#### 2.3 Session Types Updated
**File**: `src/types/auth.d.ts`
- All role type definitions include `"masteradmin"`

### Phase 3: Hide MasterAdmin from User Management

**File**: `src/app/api/admin/admins/route.ts`
- Masteradmin always excluded from user list filterQuery
- Added: `filterQuery.role = { $ne: "masteradmin" };`

### Phase 4: Safe Mode Utilities

#### 4.1 Safe Mode Check Utility
**File**: `src/lib/security/safeModeCheck.ts`

```typescript
export async function isSafeModeActive(): Promise<boolean>
export function clearSafeModeCache(): void
```
- 1-minute cache to avoid excessive DB queries
- Returns `false` on error (safe default)

#### 4.2 Safe Mode Response Wrappers
**File**: `src/lib/security/safeModeResponse.ts`

```typescript
export async function withSafeModeCheck<T>(dataPromise, fallback)
export async function withSafeModeCheckArray<T>(dataPromise)
export async function withSafeModeCheckPaginated<T>(dataPromise, fallback)
export async function withSafeModeCheckSingle<T>(dataPromise)
```

### Phase 5: Safe Mode API Route

**File**: `src/app/api/admin/security-settings/safe-mode/route.ts`

- `GET /api/admin/security-settings/safe-mode` - Fetch status (masteradmin only)
- `PUT /api/admin/security-settings/safe-mode` - Toggle with password (masteradmin only)

### Phase 6: Security Settings UI

**Files**:
- `src/app/(admin)/admin/settings/security/page.tsx` - Server page
- `src/features/admin/security-settings/components/SecuritySettingsPage.tsx` - Client component

Features:
- Toggle safe mode with password verification
- Visual indicators for safe mode status
- Warning messages and documentation
- Accessible only to masteradmin role

### Phase 7: Environment Variables

**File**: `src/config/index.ts`

Added:
```typescript
MASTERADMIN_MAIL: process.env.MASTERADMIN_MAIL as string,
MASTERADMIN_PASSWORD: process.env.MASTERADMIN_PASSWORD as string,
```

### Phase 8: Menu Entry

**File**: `src/data/menuData.ts`

Added security settings to Settings menu:
```typescript
{
  id: "security-settings",
  label: "Security Settings",
  href: "/admin/settings/security",
  permission: PERMISSIONS.SETTINGS.GENERAL, // Only accessible to masteradmin (checked in page)
}
```

---

## 📋 Remaining Tasks

### 1. Apply Safe Mode to GET Endpoints

The safe mode utilities are ready but need to be applied to the 193 GET endpoints identified in the API report.

**Pattern to apply**:

```typescript
// Before:
export async function GET(request: NextRequest) {
  // ... auth checks ...
  await connectToDatabase();
  const data = await SomeModel.find({});
  return NextResponse.json({ success: true, data });
}

// After:
import { withSafeModeCheckArray } from "@/lib/security/safeModeResponse";

export async function GET(request: NextRequest) {
  // ... auth checks ...
  await connectToDatabase();
  const dataPromise = SomeModel.find({});
  return withSafeModeCheckArray(dataPromise);
}
```

**Priority endpoints to update** (high-risk data exposure):

1. **Dashboard Stats** - `src/app/api/admin/dashboard/stats/route.ts`
2. **Customers** - `src/app/api/admin/customers/route.ts`
3. **Orders** - `src/app/api/admin/orders/[id]/route.ts`
4. **Products** - `src/app/api/admin/products/route.ts`
5. **Reports** - `src/app/api/admin/reports/summary/route.ts`
6. **Sales/Revenue data** - Various dashboard endpoints

**Lower priority** (already filtered by permissions):
- Settings endpoints
- Configuration endpoints
- Non-sensitive data

### 2. Create MasterAdmin User ✅ COMPLETED

**Implemented via**: `src/app/api/seed/route.ts`

The main seed endpoint (`POST /api/seed`) now includes MasterAdmin creation:
- Reads `MASTERADMIN_MAIL` and `MASTERADMIN_PASSWORD` from environment variables
- Checks if MasterAdmin already exists (by email)
- Creates MasterAdmin with role "masteradmin" if not exists
- Skips if already exists or env vars not set

**Dedicated MasterAdmin Endpoint**: `src/app/api/admin/seed/masteradmin/route.ts`

Additional endpoint for managing MasterAdmin separately:

- `POST /api/admin/seed/masteradmin` - Create or update MasterAdmin
  - Requires MasterAdmin or SuperAdmin authentication
  - Creates new MasterAdmin if doesn't exist
  - Updates password and role if exists
  - Returns user data (without password)

- `GET /api/admin/seed/masteradmin` - Check MasterAdmin status
  - Requires MasterAdmin or SuperAdmin authentication
  - Returns whether MasterAdmin exists
  - Checks if env vars are configured
  - Returns MasterAdmin info (safe fields only)

**Environment Variables Required**:
```env
MASTERADMIN_MAIL=masteradmin@example.com
MASTERADMIN_PASSWORD=secure_password_here
```

### 3. Testing Checklist

- [ ] MasterAdmin user can login
- [ ] MasterAdmin can access all admin areas
- [ ] MasterAdmin does NOT appear in user management table
- [ ] Other admins cannot see MasterAdmin in user list
- [ ] Security settings page accessible only to MasterAdmin
- [ ] Safe mode toggle works with correct password
- [ ] Safe mode toggle fails with wrong password
- [ ] When safe mode ON, dashboard shows empty stats
- [ ] When safe mode ON, customer list is empty
- [ ] When safe mode ON, order list is empty
- [ ] When safe mode ON, product list is empty
- [ ] No errors shown to UI when safe mode is ON
- [ ] Safe mode OFF restores all data
- [ ] Cache expires after 1 minute
- [ ] Clearing cache takes effect immediately

---

## 📁 Files Modified/Created

### Modified Files:
1. `src/config/index.ts` - Added MASTERADMIN env vars
2. `src/middleware.ts` - Added masteradmin to role checks
3. `src/types/auth.d.ts` - Updated role types
4. `src/features/admin/admins/schema/admin.schema.ts` - Added masteradmin role
5. `src/app/api/admin/admins/route.ts` - Hide masteradmin from list
6. `src/hook/useHasPermission.ts` - Masteradmin bypass
7. `src/app/api/admin/permissions/user-permissions/route.ts` - Masteradmin bypass
8. `src/lib/permissions/server.ts` - Masteradmin bypass
9. `src/data/menuData.ts` - Added security settings menu entry
10. `src/components/Layout/Sidebar/Sidebar.tsx` - Added masteradmin bypass for menu visibility
11. `src/components/UserPermissionsWrapper.tsx` - Added masteradmin bypass for permission checks
12. `src/lib/permissions/checkPermission.ts` - Added masteradmin bypass with isMasterAdmin flag
13. `src/app/api/admin/dashboard/stats/route.ts` - Added masteradmin bypass for data visibility
14. `src/app/api/admin/order-management/route.ts` - Added masteradmin bypass for order access
15. `src/app/api/admin/order-management/incomplete-order/route.ts` - Added masteradmin bypass
16. `src/app/api/admin/order-management/cod-change/route.ts` - Added masteradmin bypass
17. `src/app/api/admin/dashboard/order-sources/route.ts` - Added masteradmin bypass
18. `src/features/admin/followups/server/getAllFollowup.ts` - Added masteradmin bypass
19. `src/features/admin/order-details/server/nextOrder.ts` - Added masteradmin bypass
20. `src/app/api/seed/route.ts` - Added MasterAdmin seeding logic

### New Files Created:
1. `src/features/admin/security-settings/schema/securitySettings.schema.ts`
2. `src/lib/security/safeModeCheck.ts`
3. `src/lib/security/safeModeResponse.ts`
4. `src/app/api/admin/security-settings/safe-mode/route.ts`
5. `src/app/(admin)/admin/settings/security/page.tsx`
6. `src/features/admin/security-settings/components/SecuritySettingsPage.tsx`
7. `src/app/api/admin/seed/masteradmin/route.ts` - Dedicated MasterAdmin management endpoint

---

## 🔐 Security Notes

1. **Silent Failure**: Safe mode returns empty data, not errors - prevents tipping off attackers
2. **Password Protection**: Toggle requires MasterAdmin password verification
3. **Cache Management**: 1-minute cache balances performance and security
4. **Affects Everyone**: Safe mode blocks ALL users including MasterAdmin (intentional design)
5. **Singleton Pattern**: Security settings stored as single document in DB

---

## 🚀 Quick Start for Next Session

1. **Review completed files** above to understand the implementation
2. **Apply safe mode wrappers** to priority GET endpoints (see task #1 below)
3. **Create MasterAdmin user** via `/api/seed` or `/api/admin/seed/masteradmin`
4. **Test the complete flow** end-to-end

## 🎯 Usage: Creating MasterAdmin

### Option 1: Via Main Seed Endpoint
```bash
# Set environment variables first
MASTERADMIN_MAIL=masteradmin@example.com
MASTERADMIN_PASSWORD=your_secure_password

# Then run the seed endpoint
POST /api/seed
```

### Option 2: Via Dedicated MasterAdmin Endpoint
```bash
# Requires existing SuperAdmin or MasterAdmin authentication
POST /api/admin/seed/masteradmin

# Check if MasterAdmin exists
GET /api/admin/seed/masteradmin
```

### Option 3: Direct Database Creation
```javascript
// In MongoDB shell or via database client
db.admins.insertOne({
  email: "masteradmin@example.com",
  password: "hashed_password_here", // Pre-hashed or use the schema middleware
  role: "masteradmin",
  isActive: true,
  name: "Master Admin"
})
```

---

## 📞 Contact Points

For questions about this implementation:
- Plan file: `C:\Users\mdsaj\.claude\plans\joyful-swimming-lemon.md`
- API endpoints report: `D:/projects/holy-gift-ecommerce/API-endpoints-report.md`
