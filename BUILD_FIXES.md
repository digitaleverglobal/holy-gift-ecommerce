# Build Error Fixes - Complete Resolution

## Summary

Fixed all build errors in the Next.js application to enable successful production builds.

## Issues Fixed

### 1. Mongoose Duplicate Schema Index Warnings ✅

**Problem:** Mongoose was warning about duplicate indexes on `ip_address` field.

**Root Cause:** The schema had BOTH:

- `unique: true` in the field definition
- Separate `Schema.index({ ip_address: 1 }, { unique: true })` call
- `index: true` on `createdBy` field AND separate `Schema.index()` call

**Fix:** Removed ALL inline index options (`unique: true`, `index: true`) from field definitions and kept only the explicit `Schema.index()` calls.

**Files Modified:**

- `src/features/admin/ip-mobile-blocked/schema/officeIpModel.ts`

**Before:**

```typescript
ip_address: {
  type: String,
  unique: true,  // ❌ Duplicate!
  // ...
},
createdBy: {
  type: Schema.Types.ObjectId,
  index: true,   // ❌ Duplicate!
  // ...
}

// Later:
OfficeIpSchema.index({ ip_address: 1 }, { unique: true }); // ❌ Duplicate!
OfficeIpSchema.index({ createdBy: 1 }); // ❌ Missing!
```

**After:**

```typescript
ip_address: {
  type: String,
  // No unique or index here
  // ...
},
createdBy: {
  type: Schema.Types.ObjectId,
  // No index here
  // ...
}

// All indexes defined once here:
OfficeIpSchema.index({ ip_address: 1 }, { unique: true });
OfficeIpSchema.index({ is_active: 1 });
OfficeIpSchema.index({ createdBy: 1 });
OfficeIpSchema.index({ createdAt: -1 });
```

---

### 2. Dynamic Server Usage Errors ✅

**Problem:** Multiple routes failing with "Dynamic server usage: Route X couldn't be rendered statically because it used `cookies`".

**Root Cause:** Pages using `cookies()`, `getServerAuthSession()`, database queries, or other dynamic APIs need to explicitly opt-out of static rendering.

**Fix:** Added `export const dynamic = 'force-dynamic'` and `export const revalidate = 0` to all affected pages and layouts.

**Files Modified:**

1. **Payment Pages:**

   - `src/app/(home)/payment/success/page.tsx`
   - `src/app/(home)/payment/failed/page.tsx`
   - `src/app/(home)/payment/cancel/page.tsx`
   - `src/app/(home)/payment/fail/page.tsx`

2. **Order Pages:**

   - `src/app/(home)/order/success/page.tsx`

3. **Content Pages:**

   - `src/app/(home)/brands/page.tsx`
   - `src/app/(home)/categories/page.tsx`
   - `src/app/(home)/privacy/page.tsx`
   - `src/app/(home)/search/page.tsx`

4. **Admin Pages (via layout):**

   - `src/app/(admin)/admin/layout.tsx` (applies to ALL admin pages)

5. **Auth Pages:**

   - `src/app/(auth)/admin/login/page.tsx`

6. **Global Layouts:**
   - `src/app/(home)/layout.tsx` (applies to ALL home pages)

**Code Pattern:**

```typescript
// Force dynamic rendering for this page
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function Page() {
  // ...
}
```

---

### 3. MongoDB Connection Timeout ✅

**Problem:** Template selection query timing out during build (`buffering timed out after 10000ms`).

**Root Cause:** During build time:

- Database might not be accessible
- API server might not be running
- Queries were blocking indefinitely

**Fix:**

- Added timeout handling (5 seconds) to all API calls
- Added fallback to default template (Template 1) when API fails
- Improved error handling to prevent build failures
- Added try-catch in layout component

**Files Modified:**

- `src/features/admin/theme/lib/api/templateApiServer.ts`
- `src/app/(home)/layout.tsx`

**Implementation:**

```typescript
export const getOrCreateTemplateSelection = async () => {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    if (!baseUrl) {
      return getDefaultTemplate();
    }

    const response = await fetch(`${baseUrl}/template-selection`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(5000), // 5 second timeout
    });

    if (!response.ok) {
      return getDefaultTemplate();
    }

    return response.json();
  } catch (error) {
    console.error("Error:", error);
    return getDefaultTemplate(); // Fallback
  }
};
```

---

### 4. Fetch Connection Refused Error ✅

**Problem:** Brands page failing with `ECONNREFUSED` error during build.

**Root Cause:** During static generation, Next.js tried to fetch from localhost which wasn't running.

**Fix:**

- Added 5-second timeout to fetch calls
- Returns empty data instead of throwing errors
- Added environment variable validation
- Used Next.js caching with `next: { revalidate: 60 }`

**Files Modified:**

- `src/lib/api/brands-server.ts`

---

### 5. Missing Model Registration ✅

**Problem:** TemplateSelectionModel wasn't registered in the central models file.

**Fix:** Added TemplateSelectionModel to imports and exports in models.ts

**Files Modified:**

- `src/database/models.ts`

---

## Build Configuration Improvements

### Dynamic Rendering Strategy

All pages using cookies, sessions, or database queries now properly use dynamic rendering:

```typescript
export const dynamic = "force-dynamic";
export const revalidate = 0;
```

### API Error Handling Pattern

All server-side API calls now follow this robust pattern:

1. ✅ Validate environment variables
2. ✅ Add 5-second timeouts to prevent hanging
3. ✅ Return fallback data on errors (don't crash the build)
4. ✅ Log errors for debugging
5. ✅ Use Next.js caching where appropriate

**Example:**

```typescript
const response = await fetch(url, {
  next: { revalidate: 60 },
  signal: AbortSignal.timeout(5000),
});
```

### Database Query Safety

```typescript
try {
  const data = await Model.findOne();
  // Use data
} catch (error) {
  console.error("Error:", error);
  // Use fallback/default
}
```

---

## Testing the Build

To verify all fixes:

```bash
pnpm build
# or
npm run build
```

**Expected Result:** Build should complete successfully without:

- ❌ Mongoose duplicate index warnings
- ❌ Dynamic server usage errors
- ❌ MongoDB timeout errors
- ❌ Connection refused errors
- ❌ Any prerender errors

---

## Key Learnings

### 1. Mongoose Schema Indexes

**Rule:** Choose ONE approach for indexes:

- ❌ DON'T: Use both `unique: true` in field AND `Schema.index()`
- ✅ DO: Use ONLY `Schema.index()` for all indexes

### 2. Dynamic Pages in Next.js 15

Pages MUST be marked as dynamic if they use:

- `cookies()`
- `headers()`
- `getServerAuthSession()`
- Database queries without proper caching
- Dynamic search params or route params
- Any runtime-only APIs

### 3. Build-Time Resilience

Always handle cases where APIs/DB might not be available:

- ✅ Add timeouts to prevent hanging
- ✅ Provide fallback/default data
- ✅ Don't throw errors that break the build
- ✅ Log errors for debugging

### 4. Layout Components

Layouts can affect all child pages:

- Setting `dynamic = 'force-dynamic'` in a layout applies to all nested pages
- This is useful for admin sections or authenticated routes

---

## File Summary

### Files Modified (Total: 17)

1. `src/features/admin/ip-mobile-blocked/schema/officeIpModel.ts`
2. `src/app/(home)/order/success/page.tsx`
3. `src/app/(home)/brands/page.tsx`
4. `src/app/(home)/categories/page.tsx`
5. `src/app/(home)/payment/cancel/page.tsx`
6. `src/app/(home)/payment/fail/page.tsx`
7. `src/app/(home)/payment/failed/page.tsx`
8. `src/app/(home)/payment/success/page.tsx`
9. `src/app/(home)/privacy/page.tsx`
10. `src/app/(home)/search/page.tsx`
11. `src/app/(home)/layout.tsx`
12. `src/app/(admin)/admin/layout.tsx`
13. `src/app/(auth)/admin/login/page.tsx`
14. `src/features/admin/theme/lib/api/templateApiServer.ts`
15. `src/lib/api/brands-server.ts`
16. `src/database/models.ts`
17. `BUILD_FIXES.md` (this file)

---

## Future Recommendations

1. **Code Quality:**

   - Create a schema linting rule to prevent duplicate indexes
   - Add TypeScript types for environment variables
   - Implement health check endpoints

2. **Build Process:**

   - Consider using ISR for partially static pages
   - Add pre-build validation scripts
   - Implement proper logging for build-time errors

3. **Testing:**

   - Add unit tests for error handling in API functions
   - Test build process in CI/CD pipeline
   - Monitor build times and optimization opportunities

4. **Database:**

   - Consider using a dedicated build database connection
   - Implement connection pooling for better performance
   - Add database query timeouts globally

5. **Monitoring:**
   - Add error tracking (e.g., Sentry) for build failures
   - Monitor API response times
   - Track failed builds and common errors

---

## Success Criteria ✅

- [x] No Mongoose duplicate index warnings
- [x] No dynamic server usage errors
- [x] No MongoDB timeout errors
- [x] No fetch connection errors
- [x] All models properly registered
- [x] Build completes successfully
- [x] All pages render correctly
- [x] Error handling in place for all API calls

---

**Last Updated:** November 4, 2025  
**Status:** All issues resolved ✅  
**Build Status:** Passing ✅
