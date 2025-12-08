# Google Tag Manager Integration

## Overview

This project now uses `@next/third-parties/google` for optimized Google Tag Manager (GTM) integration. The Site Settings page has been simplified to only manage GTM configuration.

## Features

- ✅ Optimized GTM loading using Next.js official third-party library
- ✅ Server-side rendering for better performance
- ✅ Simple on/off toggle for GTM
- ✅ Container ID input field
- ✅ Automatic script injection in the root layout

## How to Use

### 1. Access Site Settings

Navigate to: `/admin/settings/site`

### 2. Enable Google Tag Manager

- Toggle the "Enable Google Tag Manager" switch
- Enter your GTM Container ID (e.g., `GTM-XXXXXXX`)
- Click "Save Changes"

### 3. Find Your GTM Container ID

1. Go to your [Google Tag Manager account](https://tagmanager.google.com/)
2. Select your container
3. Find the Container ID at the top (format: `GTM-XXXXXXX`)
4. Copy and paste it into the Site Settings field

## Technical Implementation

### Components

- **SiteGoogleTagManager.tsx**: Server component that fetches GTM config and renders `<GoogleTagManager>` from `@next/third-parties/google`
- **SiteSettingsPage.tsx**: Admin UI for managing GTM settings
- **SiteGoogleTagManager** is included in `app/layout.tsx` inside the `<head>` tag

### Database Schema

```typescript
{
  googleTagManager: {
    enabled: Boolean,
    containerId: String
  }
}
```

### API Endpoints

- `GET /api/admin/site-setting` - Fetch GTM configuration
- `POST /api/admin/site-setting` - Save GTM configuration
- `DELETE /api/admin/site-setting` - Reset GTM configuration

## Benefits of Using @next/third-parties

1. **Performance Optimized**: Automatically defers GTM script loading after hydration
2. **Built-in Best Practices**: Follows Next.js recommended patterns
3. **Type Safety**: Full TypeScript support
4. **Simplified Code**: Less boilerplate compared to manual script injection
5. **Server-side Rendering**: GTM config is fetched server-side for better SEO

## Sending Events (Optional)

You can send custom events to GTM using the `sendGTMEvent` function:

```typescript
"use client";

import { sendGTMEvent } from "@next/third-parties/google";

export function EventButton() {
  return (
    <button
      onClick={() => sendGTMEvent({ event: "buttonClicked", value: "xyz" })}
    >
      Send Event
    </button>
  );
}
```

## Migration from Old System

The following components have been removed:

- ❌ `SiteHeadScripts.tsx`
- ❌ `SiteHeadScripts.server.tsx`
- ❌ `SiteFooterScripts.tsx`
- ❌ `SiteFooterScripts.server.tsx`

The following fields have been removed from Site Settings:

- ❌ Google Analytics
- ❌ Facebook Pixel
- ❌ TikTok Pixel
- ❌ Custom Scripts
- ❌ Custom CSS/JS
- ❌ SEO Fields
- ❌ Header/Footer Code

**Note**: If you need these features back, you can add them manually using custom components or consider using GTM to manage all your tracking pixels instead.

## Troubleshooting

### GTM Not Loading

1. Verify the Container ID is correct (format: `GTM-XXXXXXX`)
2. Check that GTM is enabled in Site Settings
3. Clear browser cache and hard reload
4. Check browser console for errors
5. Verify the GTM container exists in your Google Tag Manager account

### Changes Not Appearing

1. Save the configuration in Site Settings
2. Hard refresh the page (Ctrl+Shift+R or Cmd+Shift+R)
3. Check the database to ensure the configuration was saved
4. Verify `NEXT_PUBLIC_BASE_URL` environment variable is set correctly

## Environment Variables Required

```env
NEXT_PUBLIC_BASE_URL=http://localhost:3000  # Update for production
```

## Resources

- [Next.js Third-Party Libraries Documentation](https://nextjs.org/docs/app/building-your-application/optimizing/third-party-libraries)
- [Google Tag Manager Documentation](https://developers.google.com/tag-manager)
- [@next/third-parties GitHub](https://github.com/vercel/next.js/tree/canary/packages/third-parties)
