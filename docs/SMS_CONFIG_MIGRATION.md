# SMS Configuration Migration Guide

## Overview

This guide explains the migration from the old flat SMS configuration structure to the new provider-specific nested structure. This change improves user experience by preventing credential confusion when switching between SMS providers.

## What Changed?

### Old Structure (Before Migration)

All SMS providers shared the same credential fields:

```typescript
{
  provider: "SMSQ",
  enabled: true,
  receive_sms_number: "01700000000",
  apiKey: "xyz123",      // Shared field
  clientId: "client456", // Shared field
  senderId: "MySender"   // Shared field
}
```

**Problem**: When switching from SMSQ to REVE SMS, the old SMSQ credentials would appear in the REVE SMS form fields, causing confusion.

### New Structure (After Migration)

Each provider has its own dedicated configuration object:

```typescript
{
  provider: "SMSQ",
  enabled: true,
  receive_sms_number: "01700000000",

  // SMSQ-specific credentials
  smsqConfig: {
    apiKey: "smsq_xyz123",
    clientId: "smsq_client456",
    senderId: "SMSQSender"
  },

  // REVE SMS-specific credentials (empty when not active)
  reveSmsConfig: {
    apiKey: "",
    secretKey: "",
    clientId: "",
    senderId: ""
  },

  // Other provider configs...
  bulkSmsDhakaConfig: { apiKey: "" },
  bulkSmsBdConfig: { apiKey: "", senderId: "" },
  smsInBdConfig: { apiKey: "", senderId: "8809617614969" },
  customConfig: { apiUrl: "", httpMethod: "GET", parameters: "", headers: "" }
}
```

**Benefit**: Each provider's credentials are stored separately. When you switch providers, you see only that provider's credentials, not leftovers from another provider.

## Provider-Specific Configurations

### 1. Bulk SMS Dhaka

```typescript
bulkSmsDhakaConfig: {
  apiKey: string;
}
```

### 2. Bulk SMS BD

```typescript
bulkSmsBdConfig: {
  apiKey: string,
  senderId: string
}
```

### 3. SMS in BD

```typescript
smsInBdConfig: {
  apiKey: string,
  senderId: string  // Default: "8809617614969"
}
```

### 4. REVE SMS

```typescript
reveSmsConfig: {
  apiKey: string,
  secretKey: string,
  clientId?: string,  // Optional, for balance check
  senderId: string
}
```

### 5. SMSQ

```typescript
smsqConfig: {
  apiKey: string,
  clientId: string,
  senderId: string
}
```

### 6. Custom API

```typescript
customConfig: {
  apiUrl: string,
  httpMethod: "GET" | "POST",
  parameters: string,
  headers?: string
}
```

## Migration Steps

### Automatic Migration (Recommended)

1. **Backup your database** (Always do this before migrations!)

   ```bash
   mongodump --uri="your_mongodb_uri" --out=./backup
   ```

2. **Run the migration script**

   ```bash
   # Using ts-node
   npx ts-node scripts/migrate-sms-config.ts

   # Or using Node.js (if TypeScript is compiled)
   node scripts/migrate-sms-config.js
   ```

3. **Verify the migration**
   - Check the console output for migration results
   - Log into your admin panel
   - Go to Settings > SMS Config
   - Switch between different providers to verify credentials are preserved separately

### Manual Migration (If Needed)

If you prefer to migrate manually or the script fails:

1. Connect to your MongoDB database
2. For each SMS configuration document:
   ```javascript
   db.smsconfigs.updateOne(
     { provider: "SMSQ" },
     {
       $set: {
         smsqConfig: {
           apiKey: "$apiKey",
           clientId: "$clientId",
           senderId: "$senderId",
         },
         bulkSmsDhakaConfig: { apiKey: "" },
         bulkSmsBdConfig: { apiKey: "", senderId: "" },
         smsInBdConfig: { apiKey: "", senderId: "8809617614969" },
         reveSmsConfig: {
           apiKey: "",
           secretKey: "",
           clientId: "",
           senderId: "",
         },
         customConfig: {
           apiUrl: "",
           httpMethod: "GET",
           parameters: "",
           headers: "",
         },
       },
     }
   );
   ```
   Adjust the field mapping based on your active provider.

## Files Changed

### Core Files

- `src/features/admin/sms/types/smsConfig.types.ts` - Updated type definitions
- `src/features/admin/sms/schema/smsConfigSchema.ts` - Updated MongoDB schema
- `src/features/admin/sms/validations/smsConfig.validation.ts` - Updated validation schemas
- `src/features/admin/sms/components/SMSConfigForm.tsx` - Updated form to use nested configs
- `src/features/admin/sms/utils/configHelper.ts` - New helper for backward compatibility
- `src/features/admin/sms/utils/smsService.ts` - Updated to use config helper
- `src/app/api/admin/sms-config/route.ts` - Updated API route
- `src/app/api/admin/sms-balance/route.ts` - Updated balance check route

### Migration Script

- `scripts/migrate-sms-config.ts` - Automated migration script

### Documentation

- `docs/SMS_CONFIG_MIGRATION.md` - This file

## Testing After Migration

1. **Test each provider**:

   - Configure credentials for each provider
   - Switch between providers
   - Verify that credentials don't bleed between providers

2. **Test SMS sending**:

   - Send a test SMS with each configured provider
   - Verify SMS delivery

3. **Test balance checking**:
   - Check balance for providers that support it
   - Verify correct credentials are used

## Rollback Plan

If you need to rollback:

1. **Restore from backup**

   ```bash
   mongorestore --uri="your_mongodb_uri" ./backup
   ```

2. **Revert code changes**

   ```bash
   git revert <migration-commit-hash>
   ```

3. **Redeploy the application**

## Troubleshooting

### Migration Script Fails

**Error**: "Cannot find module"

```bash
# Install dependencies
npm install
```

**Error**: "MONGODB_URI not set"

```bash
# Set environment variable
export MONGODB_URI="mongodb://localhost:27017/your-database"
# Or create a .env file with MONGODB_URI
```

### Form Shows Empty Fields

This is expected if you haven't configured that provider yet. Each provider's credentials are independent.

**Solution**: Fill in the credentials for the provider you want to use.

### Balance Check Fails

**Cause**: Provider credentials might not be properly migrated.

**Solution**:

1. Check the provider-specific config in the database
2. Re-enter the credentials in the admin panel
3. Test the balance check again

### SMS Sending Fails

**Cause**: The provider implementation might not be reading from the new config structure.

**Solution**:

1. Verify `configHelper.ts` is being used in `smsService.ts`
2. Check console logs for configuration errors
3. Verify credentials are correct for the active provider

## Benefits of This Change

1. **No More Credential Confusion**: Each provider's credentials are isolated
2. **Better User Experience**: When switching providers, you see clean, empty fields
3. **Easier Multi-Provider Setup**: Configure multiple providers and switch between them easily
4. **Data Integrity**: No accidental overwriting of credentials
5. **Future-Proof**: Easy to add new providers without affecting existing ones

## Support

If you encounter any issues:

1. Check the troubleshooting section above
2. Review the migration script output for errors
3. Check application logs
4. Contact the development team

## Version History

- **v2.0.0** (2024-12-29): Migrated to provider-specific configuration structure
- **v1.0.0**: Original flat configuration structure
