# Holy Gift E-Commerce Platform

A comprehensive e-commerce platform built with Next.js, featuring advanced order management, payment gateway integrations, and Facebook ad tracking capabilities.

## Features

### Core E-Commerce

- Product catalog with variants and attributes
- Shopping cart and checkout system
- Multiple payment gateway integrations (SSLCommerz, bKash)
- Customer account management
- Order tracking and management

### Admin Features

- Order management with advanced filtering
- Customer management with fraud detection
- Product campaign management
- SMS notifications and IVR integration
- Invoice generation
- Delivery partner integrations (Steadfast, RedX, Pathao)

### Marketing & Analytics

- **Facebook Ad Tracking** - Track which Facebook campaigns generate orders
  - Automatic tracking via URL parameters
  - Manual entry for phone/POS orders
  - ROI calculation and campaign performance analysis
  - See: [Facebook Ad Tracking Guide](FACEBOOK_AD_TRACKING_GUIDE.md) | [Detailed Docs](docs/FACEBOOK_AD_TRACKING.md)

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [https://kafelamart.com](https://kafelamart.com) with your browser to see the result.

## Documentation

- [Facebook Ad Tracking Guide](FACEBOOK_AD_TRACKING_GUIDE.md) - Quick start guide for Facebook ad tracking
- [Facebook Ad Tracking Docs](docs/FACEBOOK_AD_TRACKING.md) - Comprehensive documentation
- [Product Payment Configuration](docs/PRODUCT_PAYMENT_CONFIGURATION.md) - Product payment options
- [Steadfast Integration](docs/STEADFAST_INTEGRATION_AUDIT.md) - Delivery partner integration
- [SMS Configuration](docs/SMS_CONFIG_MIGRATION.md) - SMS notification setup
- [IVR Integration](docs/ECHOREACH_IVR_INTEGRATION.md) - Voice call notifications

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
