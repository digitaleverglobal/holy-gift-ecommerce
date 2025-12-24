# SMSQ Provider Integration Guide

## Overview

This guide documents the integration of **SMSQ Global** SMS provider alongside the existing **SMS in BD** provider in the custom SMS configuration system. The system now supports multiple providers through the CUSTOM provider type, automatically detecting which provider to use based on the API URL.

## Supported Providers

### 1. SMS in BD

- **API URL**: `https://api.smsinbd.com/sms-api/sendsms`
- **Balance URL**: `https://api.smsinbd.com/sms-api/balance`
- **Parameters**: Uses `api_token`, `senderid`, `message`, `contact_number`
- **Balance Display**: Shows mask, nonmask, and voice SMS counts

### 2. SMSQ Global

- **API URL**: `https://api.smsq.global/api/v2`
- **Balance URL**: `https://api.smsq.global/api/v2/Balance`
- **Parameters**: Uses `ApiKey`, `ClientId`, `SenderId`, `Message`, `MobileNumbers`
- **Balance Display**: Shows credits in EUR (€)
- **Message Status**: Supports delivery status tracking

## Database Configuration

### SMSQ Configuration Example

```json
{
  "enabled": true,
  "provider": "CUSTOM",
  "sendFollowupSMS": false,
  "apiKey": "msMH4firREcRXMHJMv25",
  "senderId": "8809617624063",
  "apiUrl": "https://api.smsq.global/api/v2",
  "httpMethod": "GET",
  "parameters": "ApiKey={o/jl0m3djlAywZkUfqw2CdUa/STqLA3Tx82znGdTdJw=}&ClientId={9e39ca54-c1bc-44d1-b64c-9c70a9afd87e}",
  "headers": "",
  "receive_sms_number": "01701741656"
}
```

**Important Notes for SMSQ:**

- The `apiKey` field can store any reference value
- The actual ApiKey and ClientId must be in the `parameters` field using the format: `ApiKey={key}&ClientId={id}`
- The curly braces `{}` are important for proper parsing
- The `senderId` is used as the SMSQ SenderId

### SMS in BD Configuration Example

```json
{
  "enabled": true,
  "provider": "CUSTOM",
  "sendFollowupSMS": false,
  "apiKey": "msMH4firREcRXMHJMv25",
  "senderId": "8809617624063",
  "apiUrl": "https://api.smsinbd.com/sms-api/sendsms",
  "httpMethod": "GET",
  "parameters": "api_token=ddyRvVUqr9sdo6TUzvsy28XMrF7eQC77WPLPkw9I&senderid=8809617614970&message={sms_text}&contact_number={mobile_number}",
  "headers": "",
  "receive_sms_number": "01701741656"
}
```

## Implementation Details

### Provider Detection

The system automatically detects which provider to use based on the `apiUrl`:

```typescript
private detectProvider(): "SMS_IN_BD" | "SMSQ" | "GENERIC" {
  const apiUrl = customConfig.apiUrl?.toLowerCase() || "";

  if (apiUrl.includes("smsinbd.com")) {
    return "SMS_IN_BD";
  } else if (apiUrl.includes("smsq.global")) {
    return "SMSQ";
  }
  return "GENERIC";
}
```

### SMSQ API Integration

#### Send SMS (GET Method)

```typescript
const params = new URLSearchParams({
  ApiKey: apiKey,
  ClientId: clientId,
  SenderId: senderId,
  Message: message,
  MobileNumbers: numbersString,
});

const url = `${apiUrl}/SendSMS?${params.toString()}`;
const response = await fetch(url, { method: "GET" });
const result = await response.json();

// Success check
if (result.ErrorCode === 0) {
  // SMS sent successfully
}
```

#### Send SMS (POST Method)

```typescript
const requestBody = {
  SenderId: senderId,
  Message: message,
  MobileNumbers: numbersString,
  ApiKey: apiKey,
  ClientId: clientId,
  Is_Unicode: false,
  Is_Flash: false,
};

const response = await fetch(`${apiUrl}/SendSMS`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(requestBody),
});
```

#### Check Balance

```typescript
const params = new URLSearchParams({
  ApiKey: apiKey,
  ClientId: clientId,
});

const balanceUrl = `${apiUrl}/Balance?${params.toString()}`;
const response = await fetch(balanceUrl, { method: "GET" });
const result = await response.json();

if (result.ErrorCode === 0 && result.Data) {
  const smsBalance = result.Data.find((item) => item.PluginType === "SMS");
  // smsBalance.Credits contains the balance in EUR
}
```

#### Check Delivery Status

```typescript
const params = new URLSearchParams({
  ApiKey: apiKey,
  ClientId: clientId,
  MessageId: smsId,
});

const statusUrl = `${apiUrl}/MessageStatus?${params.toString()}`;
const response = await fetch(statusUrl, { method: "GET" });
const result = await response.json();

if (result.ErrorCode === 0 && result.Data) {
  // result.Data.Status contains delivery status
  // Possible values: DELIVRD, PENDING, FAILED, EXPIRED, etc.
}
```

### SMSQ Error Codes

| ErrorCode | Description                     |
| --------- | ------------------------------- |
| 0         | Success                         |
| 001       | Account details cannot be blank |
| 003       | SenderId cannot be blank        |
| 004       | Message cannot be blank         |
| 007       | Invalid API credentials         |
| 009       | User account locked             |
| 010       | Unauthorized API access         |
| 013       | Invalid mobile numbers          |
| 015       | Invalid SenderId                |
| 1025      | Insufficient Credits            |
| 1044      | Spam Message Detected           |
| 1047      | User account inactive           |

### Status Descriptions

#### SMSQ Delivery Status

- **DELIVRD**: Message delivered successfully
- **PENDING**: Message is pending delivery
- **FAILED**: Message delivery failed
- **EXPIRED**: Message expired
- **REJECTED**: Message was rejected
- **BLACKLIST**: Number is blacklisted
- **UNDELIV**: Message undelivered
- **UNKNOWN**: Unknown status

## Frontend Integration

### Balance Display

The `SMSBalanceCard` component automatically adapts to show the appropriate balance format:

**For SMSQ:**

```jsx
<div className="flex items-center justify-between p-3 rounded-lg bg-purple-50 border">
  <div>
    <p className="font-medium text-purple-800">SMS Credits</p>
    <p className="text-sm text-purple-600">SMSQ Global</p>
  </div>
  <div className="text-right">
    <p className="text-2xl font-bold text-purple-800">
      {balance.credits} {/* e.g., "€0.6991" */}
    </p>
    <Badge variant="default">Available</Badge>
  </div>
</div>
```

**For SMS in BD:**

- Shows three separate balances: Masking SMS, Non-Masking SMS, Voice SMS
- Each with color-coded indicators (green/yellow/red)
- Total balance summary

## API Routes

### Balance Check Route

**Endpoint**: `GET /api/admin/sms-balance`

The route automatically detects the provider and formats the response accordingly:

```typescript
// For SMSQ
if (
  smsConfig.provider === "CUSTOM" &&
  smsConfig.apiUrl?.includes("smsq.global")
) {
  // Extract ApiKey and ClientId from parameters
  // Call SMSQ Balance API
  // Return formatted response
}

// For SMS in BD
if (
  smsConfig.provider === "CUSTOM" &&
  smsConfig.apiUrl?.includes("smsinbd.com")
) {
  // Extract api_token from parameters
  // Call SMS in BD Balance API
  // Return formatted response
}
```

## Testing

### Test SMSQ SMS Sending

1. Configure SMSQ credentials in the database
2. Navigate to SMS Settings page
3. The balance should display SMSQ credits
4. Send a test SMS from your application
5. Check the response for MessageId
6. Verify delivery status using the MessageId

### Test SMS in BD

1. Configure SMS in BD credentials
2. Balance should show mask/nonmask/voice counts
3. Send test SMS
4. Check delivery report

## Switching Between Providers

To switch from one provider to another, simply update the configuration:

```javascript
// Switch to SMSQ
await SMSConfigModel.findOneAndUpdate(
  {},
  {
    apiUrl: "https://api.smsq.global/api/v2",
    parameters: "ApiKey={your-key}&ClientId={your-id}",
    httpMethod: "GET",
  }
);

// Switch to SMS in BD
await SMSConfigModel.findOneAndUpdate(
  {},
  {
    apiUrl: "https://api.smsinbd.com/sms-api/sendsms",
    parameters:
      "api_token={your-token}&senderid={your-id}&message={sms_text}&contact_number={mobile_number}",
    httpMethod: "GET",
  }
);
```

The system will automatically detect and use the correct provider.

## Files Modified

1. **`smsProviders.ts`**: Enhanced `CustomAPIProvider` class with:

   - Provider detection logic
   - SMSQ-specific send SMS methods
   - SMSQ balance checking
   - SMSQ delivery status checking

2. **`route.ts`** (sms-balance): Added SMSQ balance check support

3. **`SMSBalanceCard.tsx`**: Updated to display SMSQ balance format

## Troubleshooting

### SMSQ Issues

**Error: "SMSQ ApiKey or ClientId not found in parameters"**

- Ensure parameters field contains: `ApiKey={key}&ClientId={id}` with curly braces

**Error: "Invalid API credentials" (ErrorCode: 007)**

- Verify ApiKey and ClientId are correct
- Check if account is active

**Error: "Insufficient Credits" (ErrorCode: 1025)**

- Recharge SMSQ account

### SMS in BD Issues

**Error: "API token not found"**

- Verify `api_token` is in parameters field
- Check apiKey field is populated

**Balance not showing**

- Check API credentials
- Verify internet connectivity
- Check console for error messages

## Additional Features

### Both Providers Support:

- ✅ Send SMS (GET and POST methods)
- ✅ Balance checking
- ✅ Delivery status tracking
- ✅ Multiple phone numbers
- ✅ Dynamic message content
- ✅ Error handling and logging

### SMSQ-Specific Features:

- Unicode message support (Is_Unicode parameter)
- Flash message support (Is_Flash parameter)
- Scheduled messages (SchedTime parameter)
- Bulk SMS with different messages per number

## Security Considerations

1. **API Keys**: Store in environment variables or encrypted database fields
2. **Rate Limiting**: Implement rate limiting for SMS sending
3. **Validation**: Always validate phone numbers before sending
4. **Logging**: Log all SMS operations for audit trails
5. **Error Handling**: Don't expose sensitive error details to users

## Conclusion

The SMSQ integration provides a robust, enterprise-grade SMS solution alongside SMS in BD. The automatic provider detection makes it seamless to switch between providers or use different providers for different purposes without code changes.
