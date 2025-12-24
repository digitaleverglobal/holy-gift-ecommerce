# SMSQ Debugging and Testing Guide

## Current Issue: SMS Returns 200 But Doesn't Send

### Problem Analysis

When sending SMS on login, the API returns HTTP 200 but the message doesn't actually send to the recipient.

### Debugging Steps

#### 1. Check Console Logs

After the recent updates, you should see detailed logs in your console:

```
SMS Service - Sending SMS: {
  provider: "CUSTOM",
  phoneNumbers: 1,
  messageLength: 50,
  hasTemplate: true
}

SMSQ SMS Request: {
  apiUrl: "https://api.smsq.global/api/v2",
  senderId: "8809617624063",
  originalNumbers: ["01701741656"],
  formattedNumbers: ["1701741656"],
  numbersString: "1701741656",
  messageLength: 50,
  method: "GET"
}

SMSQ GET Response: {
  status: 200,
  statusText: "OK",
  result: {
    ErrorCode: 0 or other,
    ErrorDescription: "...",
    Data: [...]
  }
}
```

#### 2. Common Issues and Solutions

**Issue 1: Phone Number Format**

- ✅ **Fixed**: Phone numbers are now formatted without country code
- Before: `88017017416 56` → After: `1701741656`
- SMSQ expects: `1XXXXXXXXX` (11 digits for Bangladesh)

**Issue 2: ApiKey/ClientId Extraction**
Check the logs for:

```
SMSQ Configuration Error: {
  hasParameters: true/false,
  parameters: "..."
}
```

If this appears, your parameters format is incorrect. Expected format:

```
ApiKey={o/jl0m3djlAywZkUfqw2CdUa/STqLA3Tx82znGdTdJw=}&ClientId={9e39ca54-c1bc-44d1-b64c-9c70a9afd87e}
```

**Issue 3: SMSQ Error Codes**

Check the `ErrorCode` in the response:

| ErrorCode | Meaning                 | Solution                             |
| --------- | ----------------------- | ------------------------------------ |
| 0         | Success                 | SMS sent successfully                |
| 007       | Invalid API credentials | Verify ApiKey and ClientId           |
| 010       | Unauthorized API access | Check IP whitelist in SMSQ dashboard |
| 013       | Invalid mobile numbers  | Check phone number format            |
| 015       | Invalid SenderId        | Verify SenderId is approved in SMSQ  |
| 1025      | Insufficient Credits    | Recharge account                     |
| 1044      | Spam Message Detected   | Modify message content               |
| 1047      | User account inactive   | Contact SMSQ support                 |

#### 3. Test SMS Sending Manually

Create a test route to send SMS directly:

```typescript
// pages/api/test-sms.ts
import { sendSMS } from "@/features/admin/sms/utils/smsService";

export async function GET() {
  const result = await sendSMS({
    phoneNumber: "1701741656", // Your test number
    customMessage: "Test message from SMSQ",
  });

  return Response.json({
    result,
    timestamp: new Date().toISOString(),
  });
}
```

Access: `http://localhost:3000/api/test-sms`

#### 4. Verify Database Configuration

Check your MongoDB configuration:

```javascript
db.smsconfigs.findOne({});
```

Should return:

```json
{
  "enabled": true,
  "provider": "CUSTOM",
  "apiUrl": "https://api.smsq.global/api/v2",
  "httpMethod": "GET",
  "parameters": "ApiKey={YOUR_KEY}&ClientId={YOUR_ID}",
  "senderId": "8809617624063",
  "receive_sms_number": "01701741656"
}
```

⚠️ **Important**: The curly braces `{}` in parameters are required!

#### 5. Check SMSQ Dashboard

1. Login to https://smsq.global
2. Go to **Reports** → **SMS History**
3. Check if messages appear there with status:
   - **Delivered**: Message was sent successfully
   - **Pending**: Message is being processed
   - **Failed**: Check error reason
   - **Blacklist**: Number is blacklisted

#### 6. Enable Detailed Logging

Add more logging to your login flow:

```typescript
// In authOptions.ts
console.log("Sending login SMS:", {
  agentName,
  email,
  dateTime,
  config: await getSMSConfig(), // Add this to check config
});

const smsResult = await sendSMS({
  templateKey: "user_login",
  variables: {
    agent_name: agentName,
    email: email,
    date_and_time: dateTime,
  },
});

console.log("Login SMS Result:", smsResult);
```

### Testing Checklist

- [ ] Database configuration is correct
- [ ] ApiKey and ClientId are properly formatted with `{}`
- [ ] Phone number in `receive_sms_number` starts with "01" or "1"
- [ ] SenderId is approved in SMSQ dashboard
- [ ] SMSQ account has sufficient credits
- [ ] Check console logs for SMSQ response
- [ ] Verify message appears in SMSQ dashboard
- [ ] Test with a simple custom message first
- [ ] Check if template variables are rendering correctly

### Expected Console Output for Successful Send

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

SMSQ GET Request URL: https://api.smsq.global/api/v2/SendSMS?ApiKey=...&ClientId=...&SenderId=8809617624063&Message=...&MobileNumbers=1701741656

SMSQ GET Response: {
  status: 200,
  statusText: "OK",
  result: {
    ErrorCode: 0,
    ErrorDescription: "Success",
    Data: [
      {
        MobileNumber: "1701741656",
        MessageId: "abc123-def456-..."
      }
    ]
  }
}

SMSQ SMS Sent Successfully: {
  messageIds: ["abc123-def456-..."],
  errorDescription: "Success"
}

SMS Service - Send Result: {
  success: true,
  message: "SMS sent successfully via SMSQ",
  hasData: true
}
```

### Common Mistakes

1. **Wrong Parameter Format**

   - ❌ `ApiKey=YOUR_KEY&ClientId=YOUR_ID` (missing braces)
   - ✅ `ApiKey={YOUR_KEY}&ClientId={YOUR_ID}` (with braces)

2. **Wrong Phone Number Format**

   - ❌ `+8801701741656` (with plus and country code)
   - ❌ `8801701741656` (with country code)
   - ✅ `01701741656` or `1701741656` (without country code)

3. **URL Encoding Issues**

   - Special characters in ApiKey/ClientId must be URL encoded
   - The system handles this automatically, but verify in logs

4. **SenderId Not Approved**
   - Check SMSQ dashboard → Settings → Sender IDs
   - Make sure your SenderId is "Approved" status

### Next Steps If Still Not Working

1. **Check Raw API Response**

   ```typescript
   // Add this in smsProviders.ts after fetch
   const rawText = await response.text();
   console.log("Raw SMSQ Response:", rawText);
   const result = JSON.parse(rawText);
   ```

2. **Test with cURL**

   ```bash
   curl "https://api.smsq.global/api/v2/SendSMS?ApiKey=YOUR_KEY&ClientId=YOUR_ID&SenderId=YOUR_SENDER&Message=Test&MobileNumbers=1701741656"
   ```

3. **Contact SMSQ Support**
   - Email: support@smsq.global
   - Provide: Account ID, Timestamp, Error Code
   - Ask about: IP whitelisting, SenderId approval, account status

### Quick Fix Commands

```javascript
// MongoDB: Update configuration
db.smsconfigs.updateOne(
  {},
  {
    $set: {
      apiUrl: "https://api.smsq.global/api/v2",
      parameters: "ApiKey={YOUR_KEY}&ClientId={YOUR_ID}",
      httpMethod: "GET",
      enabled: true,
    },
  }
);

// MongoDB: Check current config
db.smsconfigs.findOne({}, { _id: 0 });

// MongoDB: Test with different phone format
db.smsconfigs.updateOne(
  {},
  { $set: { receive_sms_number: "1701741656" } } // Try without leading 0
);
```

### Success Indicators

✅ **SMS is working when you see:**

1. Console log: `SMSQ SMS Sent Successfully`
2. `ErrorCode: 0` in response
3. `MessageId` in response data
4. Message appears in SMSQ dashboard
5. SMS received on phone within 1-2 minutes

### Failure Indicators

❌ **SMS is NOT working when you see:**

1. `ErrorCode` other than 0
2. Error in console logs
3. No MessageId in response
4. Empty Data array in response
5. No message in SMSQ dashboard

---

**Last Updated**: December 24, 2025  
**Version**: 2.0 (With detailed logging and phone formatting fixes)
