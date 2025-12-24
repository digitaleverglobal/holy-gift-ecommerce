# SMSQ SMS Fix Summary

## Issue

SMS was returning HTTP 200 but not actually sending messages when users logged in.

## Root Cause

The phone number formatting function was adding Bangladesh country code (88/880) which SMSQ doesn't expect. SMSQ API requires phone numbers in local format (e.g., `1701741656`) without country codes.

## Changes Made

### 1. Phone Number Formatting for SMSQ

**File**: `src/features/admin/sms/utils/smsProviders.ts`

Added SMSQ-specific phone number formatter:

```typescript
private formatPhoneNumbersForSMSQ(phoneNumbers: string[]): string[] {
  return phoneNumbers.map((phone) => {
    let cleanPhone = phone.replace(/\D/g, ""); // Remove non-digits

    // Remove Bangladesh country code if present
    if (cleanPhone.startsWith("880")) {
      cleanPhone = cleanPhone.substring(3); // Remove 880
    } else if (cleanPhone.startsWith("88")) {
      cleanPhone = cleanPhone.substring(2); // Remove 88
    } else if (cleanPhone.startsWith("0")) {
      cleanPhone = cleanPhone.substring(1); // Remove leading 0
    }

    return cleanPhone;
  });
}
```

**Examples:**

- Input: `01701741656` → Output: `1701741656` ✅
- Input: `8801701741656` → Output: `1701741656` ✅
- Input: `880170174 1656` → Output: `1701741656` ✅

### 2. Detailed Logging

Added comprehensive logging to track SMS sending:

**Request Logging:**

```typescript
console.log("SMSQ SMS Request:", {
  apiUrl: customConfig.apiUrl,
  senderId,
  originalNumbers: phoneNumbers,
  formattedNumbers,
  numbersString,
  messageLength: message.length,
  method: customConfig.httpMethod || "GET",
});
```

**Response Logging:**

```typescript
console.log("SMSQ GET/POST Response:", {
  status: response.status,
  statusText: response.statusText,
  result,
});
```

**Success/Error Logging:**

```typescript
// Success
console.log("SMSQ SMS Sent Successfully:", {
  messageIds: result.Data?.map((d: any) => d.MessageId),
  errorDescription: result.ErrorDescription,
});

// Error
console.error("SMSQ Error Response:", {
  errorCode: result.ErrorCode,
  errorDescription: result.ErrorDescription,
  fullResponse: result,
});
```

### 3. Enhanced Error Messages

Improved error responses to include error codes:

**Before:**

```
SMSQ Error: Invalid API credentials
```

**After:**

```
SMSQ Error (Code 007): Invalid API credentials
```

### 4. Test API Endpoint

**File**: `src/app/api/test-sms/route.ts`

Created test endpoint for easy SMS testing:

**Usage:**

```bash
# Test with default number
GET http://localhost:3000/api/test-sms

# Test with specific number
GET http://localhost:3000/api/test-sms?phone=1701741656

# Test with custom message
GET http://localhost:3000/api/test-sms?phone=1701741656&message=Hello

```

**Response:**

```json
{
  "success": true,
  "message": "SMS sent successfully via SMSQ",
  "data": {
    "response": {
      "ErrorCode": 0,
      "ErrorDescription": "Success",
      "Data": [
        {
          "MobileNumber": "1701741656",
          "MessageId": "abc-123-def-456"
        }
      ]
    },
    "messageIds": ["abc-123-def-456"],
    "phoneNumbers": ["1701741656"]
  },
  "timestamp": "2025-12-24T10:30:00.000Z"
}
```

### 5. Service-Level Logging

**File**: `src/features/admin/sms/utils/smsService.ts`

Added logging at service level:

```typescript
console.log("SMS Service - Sending SMS:", {
  provider: config.provider,
  phoneNumbers: phoneNumbers.length,
  messageLength: message.length,
  hasTemplate: !!templateKey,
});

console.log("SMS Service - Send Result:", {
  success: result.success,
  message: result.message,
  hasData: !!result.data,
});
```

## Testing Steps

### 1. Quick Test via API

```bash
curl "http://localhost:3000/api/test-sms?phone=1701741656"
```

### 2. Test Login SMS

1. Clear browser console
2. Login to the application
3. Check console for logs:
   - Look for "SMSQ SMS Request"
   - Look for "SMSQ GET/POST Response"
   - Verify ErrorCode is 0
   - Check for MessageId in response

### 3. Verify in SMSQ Dashboard

1. Go to https://smsq.global/reports/sms
2. Check latest messages
3. Verify delivery status

## Console Output Examples

### Successful Send

```
SMS Service - Sending SMS: {
  provider: "CUSTOM",
  phoneNumbers: 1,
  messageLength: 75,
  hasTemplate: true
}

SMSQ SMS Request: {
  apiUrl: "https://api.smsq.global/api/v2",
  senderId: "8809617624063",
  originalNumbers: ["01701741656"],
  formattedNumbers: ["1701741656"],
  numbersString: "1701741656",
  messageLength: 75,
  method: "GET"
}

SMSQ GET Response: {
  status: 200,
  statusText: "OK",
  result: {
    ErrorCode: 0,
    ErrorDescription: "Success",
    Data: [{
      MobileNumber: "1701741656",
      MessageId: "abc-123-def"
    }]
  }
}

SMSQ SMS Sent Successfully: {
  messageIds: ["abc-123-def"],
  errorDescription: "Success"
}

SMS Service - Send Result: {
  success: true,
  message: "SMS sent successfully via SMSQ",
  hasData: true
}
```

### Failed Send (Invalid Credentials)

```
SMSQ Error Response: {
  errorCode: 007,
  errorDescription: "Invalid API credentials",
  fullResponse: {
    ErrorCode: 007,
    ErrorDescription: "Invalid API credentials",
    Data: null
  }
}
```

## Troubleshooting

If SMS still doesn't work after these changes:

1. **Check Database Configuration**

   ```javascript
   db.smsconfigs.findOne({});
   ```

   Verify:

   - `apiUrl` contains "smsq.global"
   - `parameters` has format: `ApiKey={key}&ClientId={id}` with braces
   - `senderId` is approved in SMSQ dashboard

2. **Check Console Logs**

   - Look for ErrorCode in response
   - If ErrorCode !== 0, check error code meaning in SMSQ_DEBUGGING_GUIDE.md

3. **Test with cURL**

   ```bash
   curl "https://api.smsq.global/api/v2/SendSMS?ApiKey=YOUR_KEY&ClientId=YOUR_ID&SenderId=YOUR_SENDER&Message=Test&MobileNumbers=1701741656"
   ```

4. **Verify SMSQ Account**
   - Login to SMSQ dashboard
   - Check credits balance
   - Verify SenderId is approved
   - Check if IP whitelisting is required

## Files Modified

1. `src/features/admin/sms/utils/smsProviders.ts` - Phone formatting & logging
2. `src/features/admin/sms/utils/smsService.ts` - Service-level logging
3. `src/app/api/test-sms/route.ts` - Test endpoint (new file)
4. `SMSQ_DEBUGGING_GUIDE.md` - Debugging documentation (new file)

## Next Actions

1. ✅ Test SMS sending via `/api/test-sms`
2. ✅ Check console logs during login
3. ✅ Verify message in SMSQ dashboard
4. ✅ Confirm SMS delivery on phone

## Notes

- Phone number formatting now removes country codes for SMSQ
- SMS in BD provider still uses original formatting (with country code)
- Both providers can coexist in the same codebase
- Switching between providers is automatic based on API URL

---

**Applied**: December 24, 2025  
**Version**: 2.0 - SMSQ Phone Formatting Fix
