# Holy Gift E-Commerce - Complete Project Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Authentication & Authorization](#authentication--authorization)
5. [Database Models](#database-models)
6. [API Routes](#api-routes)
7. [Admin Modules](#admin-modules)
8. [Client Features](#client-features)
9. [Key Libraries & Utilities](#key-libraries--utilities)
10. [Environment Configuration](#environment-configuration)
11. [Completed Features](#completed-features-recent)

---

## Project Overview

**Holy Gift E-Commerce** is a comprehensive e-commerce platform built with Next.js 15, featuring both admin and customer-facing interfaces. The platform supports:

- Multi-role authentication (admin, superadmin, masteradmin, customer)
- Complete order management system
- Point of Sale (POS) functionality
- Inventory management
- Agent incentive system
- Payment gateway integration (SSLCOMMERZ)
- Courier integration (Steadfast, EC, Pathao, etc.)
- Customer management with fraud detection
- Content management system
- Advanced reporting and analytics
- **Facebook Ad Tracking** - Track and analyze Facebook campaign performance
- **Custom Order Status System** - Configure status labels, colors, behavior mapping, and safe transition rules without code changes

---

## Tech Stack

### Frontend
- **Framework**: Next.js 15.4.10 (App Router)
- **UI**: React 19.1.0
- **Styling**: Tailwind CSS 4
- **State Management**: Zustand 5.0.6
- **Components**: Radix UI primitives
- **Icons**: Lucide React, React Icons
- **Charts**: Recharts 2.15.4
- **Rich Text**: Tiptap 3.14.0, Jodit React 5.2.19
- **Forms**: React Hook Form 7.61.1 + Zod 4.0.14
- **PDF Generation**: jsPDF 3.0.3, @react-pdf/renderer 4.3.0
- **Drag & Drop**: @hello-pangea/dnd 18.0.1

### Backend
- **Runtime**: Next.js API Routes
- **Database**: MongoDB (via Mongoose 8.16.5)
- **Authentication**: NextAuth 4.24.11
- **File Storage**: AWS S3 (@aws-sdk/client-s3 3.940.0)
- **Email**: Nodemailer 6.10.1
- **SMS**: Custom integration
- **Payment**: SSLCOMMERZ (sslcommerz-lts 1.2.0)

### Development
- **Language**: TypeScript 5
- **Package Manager**: npm
- **Linting**: ESLint 9, Prettier
- **Testing**: (Not configured)

---

## Project Structure

```
src/
├── app/                          # Next.js App Router
│   ├── (admin)/                 # Admin routes group
│   │   └── admin/               # Admin pages
│   ├── (auth)/                  # Authentication routes
│   ├── (checkout)/             # Checkout flow
│   ├── (customer)/              # Customer dashboard
│   ├── (home)/                  # Public-facing pages
│   ├── (product-details)/      # Product detail pages
│   └── api/                     # API routes
│       ├── admin/               # Admin-specific APIs
│       ├── auth/                # Authentication APIs
│       ├── customer/             # Customer APIs
│       └── [various]/           # Feature-specific APIs
├── components/                  # Shared React components
│   ├── ui/                      # Base UI components
│   ├── Shared/                  # Shared complex components
│   └── [feature]/               # Feature-specific components
├── config/                      # Configuration files
├── context/                     # React contexts
├── data/                        # Static data (menuData, etc.)
├── database/                    # Database connection & models
│   ├── db.ts                    # MongoDB connection
│   └── models.ts                # Model registry
├── features/                    # Feature-based architecture
│   ├── admin/                   # Admin features
│   ├── auth/                    # Authentication logic
│   ├── client/                  # Client-facing features
│   ├── customer/                # Customer features
│   └── customer-user/           # Customer user management
├── hook/                        # Custom hooks
├── hooks/                       # More custom hooks
├── lib/                         # Utility libraries
│   ├── api/                     # API utilities
│   ├── permissions/             # Permission helpers
│   ├── payment/                 # Payment logic
│   └── utils.ts                 # General utilities
├── middleware.ts                # Next.js middleware
├── permissions/                 # Permission definitions
├── store/                       # Zustand stores
├── types/                       # TypeScript type definitions
└── utils/                       # Utility functions
```

---

## Authentication & Authorization

### User Roles

1. **Master Admin** - Highest privilege, full system access
2. **Super Admin** - Administrative access with some restrictions
3. **Admin** - Regular admin with role-based permissions
4. **Customer** - E-commerce customer

### Authentication Flow

#### Admin Login
- **Provider**: `admin-login` (Credentials)
- **Endpoint**: `/api/admin/auth/login`
- **Session**: JWT-based (12-hour expiry)
- **Features**:
  - IP and User Agent tracking
  - SMS notification on login
  - Last login tracking

#### Customer Login
- **Provider**: `customer-login` (Credentials) or Google OAuth
- **Endpoint**: `/api/customer/auth/login`
- **Session**: JWT-based (12-hour expiry)
- **Features**:
  - Phone/Email login
  - Google OAuth integration

### Permission System

#### Permission Structure
Permissions are defined in [`src/features/admin/permission/lib/constants.ts`](src/features/admin/permission/lib/constants.ts):

```typescript
PERMISSIONS = {
  DASHBOARD: { VIEW, DASHBOARD_PROFIT, DASHBOARD_GRAPH },
  PRODUCT: { VIEW, CREATE, EDIT, DELETE },
  ORDER: { CREATE, EDIT, ALL, PENDING, ... },
  CATEGORY: { VIEW },
  BRANDS: { VIEW },
  // ... many more
}
```

#### Permission Check Flow
1. User's `admin_role` contains array of Permission IDs
2. Permission stored in session (minimal to avoid JWT bloat)
3. `checkPermission()` utility verifies access
4. Client-side components use `usePermissions` hook
5. Server-side routes use `checkServerPermission()`

### Middleware Protection

[`src/middleware.ts`](src/middleware.ts) handles:
- Route protection based on user role
- Automatic redirects for authenticated/unauthenticated users
- Separation of admin and customer areas

---

## Database Models

### Core Models

#### 1. **Admin (Admins)**
[`src/features/admin/admins/schema/admin.schema.ts`](src/features/admin/admins/schema/admin.schema.ts)

```typescript
{
  email: string (unique)
  password: string (hashed)
  name: string
  address: string
  image: string
  phone: string
  role: "admin" | "superadmin" | "masteradmin"
  admin_role: ObjectId (ref: Role)
  isActive: boolean
  lastLogin: Date
  // Agent incentive fields
  current_agent_type: "CS" | "TS" | null
  agent_status: "active" | "inactive"
  basic_salary: number
}
```

#### 2. **Customer (Customer)**
[`src/features/admin/customer/schema/customerSchema.ts`](src/features/admin/customer/schema/customerSchema.ts)

```typescript
{
  name: string
  phone: string (unique, required)
  alternative_phone: string
  email: string
  status: "active" | "inactive" | "blocked" | "blacklisted"
  customer_tag: ObjectId (ref: CustomerTag)
  notes: string
  total_order: number
  total_completed_order: number
  address: string
  district: string
  block_info: {
    status: "none" | "auto_blocked" | "manually_blocked" | "permanent" | "whitelisted"
    reason: string
    ip_address: string
    device_id: string
    phone_number: string
    blocked_at: Date
    unblock_at: Date
  }
  offers: [CustomerOffer]
}
```

#### 3. **Order (Order)**
[`src/features/admin/orders/schema/orderSchema.ts`](src/features/admin/orders/schema/orderSchema.ts)

```typescript
{
  customer: ObjectId (ref: Customer)
  shipping_address: string
  district: string
  thana: string
  delivery_location: "inside_dhaka" | "outside_dhaka"
  user_ip: string
  order_type: "online" | "pos" | "pre_order" | "dashboard"
  pos_id: ObjectId (ref: POSSession)
  pre_order_id: ObjectId (ref: PreOrder)
  order_source: ObjectId (ref: OrderSource)
  order_tag: ObjectId (ref: OrderTag)
  customer_tag: ObjectId (ref: CustomerTag)
  
  // Status & Payment
  is_duplicate: boolean
  order_status: "pending" | "not_responding" | "processing" | "delivered" | 
                "completed" | "in_courier" | "cancelled" | "returned" |
                "partially_returned" | "confirmed" | "hold" | "pending_return" |
                "damaged" | "hand_delivery" | "hand_delivery_completed" | 
                "other" | "in_complete"
  payment_method: ObjectId (ref: PaymentMethod)
  payment_status: "unpaid" | "partial" | "paid" | "refunded"
  
  // Order Details
  attachment: string
  reference_no: string
  invoice_id: string
  
  // Assignment
  courier_submitted_at: Date
  assigned_to: ObjectId (ref: Admins)
  assign_by: ObjectId (ref: Admins)
  assigned_at: Date
  
  // Courier
  selected_delivery_option: ObjectId (ref: DeliveryOption)
  device_id: string
  courier: string (enum of couriers)
  courier_inv_id: string
  courier_status: string
  
  // Pricing
  transaction_id: string
  shipping_charge: number
  subtotal: number
  discount_type: "percentage" | "amount" | "none"
  discount_amount: number
  grand_total: number
  advance_payment: number
  due_amount: number
  paid_amount: number
  courier_charge_to_me: number
  
  // Coupon
  coupon_id: ObjectId (ref: Coupon)
  coupon_code: string
  coupon_discount_type: "percentage" | "amount"
  coupon_discount_amount: number
  coupon_amount: number
  original_subtotal: number
  offer_discount_amount: number
  
  // Payment Gateway Data
  payment_gateway_data: {
    gateway: string
    payment_id: string
    redirect_url: string
  }
  
  // Steadfast Integration
  steadfast_consignment_id: number
  steadfast_invoice_id: string
  steadfast_tracking_code: string
  steadfast_status: string
  steadfast_sent_at: Date
  
  // Tracking Dates
  delivered_at: Date
  completed_at: Date
  cancelled_at: Date
  cancel_reason: ObjectId (ref: CancelReason)
  cancel_note: string
  
  // Return Tracking
  return_amount: number
  return_note: string
  return_processed_by: ObjectId (ref: Admins)
  return_processed_at: Date
  
  // Follow-up Tracking
  follow_up_date: Date
  follow_up_note: string
  hold_reason: string
  hold_set_by: ObjectId (ref: Admins)
  hold_set_at: Date
  
  // Print Tracking
  is_printed: boolean
  printed_at: Date
  printed_by: ObjectId (ref: Admins)
  
  // COD Change
  cod_change: boolean
  cod_changed_at: Date
  cod_change_approved: boolean
  cod_change_approved_at: Date
  cod_change_approved_by: ObjectId (ref: Admins)
  
  // Agent Incentive
  sale_type: "normal" | "cross_sell" | "up_sell" | "bundle" | "cs_sell" | "ts_sell"
  has_additional_products: boolean
  additional_products_amount: number

  // Bump Order Tracking
  is_bump_order: boolean
  parent_order_id: ObjectId (ref: Order)

  // Earned Offers
  earned_offers: [{
    title: string
    description: string
    offer_type: "percentage" | "value" | "free_delivery"
    value: number
    validity: number
    expires_at: Date
    source_product_id: ObjectId
    products: [...]
  }]

  // Facebook Ad Tracking
  facebook_tracking: {
    ad_account_id: string
    campaign_id: string
    adset_id: string
    ad_id: string
    click_id: string
    captured_at: Date
  }
}
```

**Order Items** (separate model):
```typescript
{
  order_id: ObjectId (ref: Order)
  product_variant_id: ObjectId (ref: ProductVariant)
  quantity: number
  unit_price: number
  subtotal: number
  discount_type: string
  discount_amount: number
  grand_total: number
  return_quantity: number
  return_reason: string
  return_date: Date
  return_status: "none" | "requested" | "approved" | "rejected" | "completed"
}
```

#### 4. **Product (Product)**
[`src/features/admin/products/schema/product.schema.ts`](src/features/admin/products/schema/product.schema.ts)

```typescript
{
  title: string
  category_id: ObjectId (ref: Category)
  brand: ObjectId (ref: Brand)
  subtitle: string
  short_description: string
  long_description: string
  images: [string]
  slug: string (unique)
  SKU: string
  regular_price: number
  special_price: number
  shipping_weight: number
  type: "single" | "combo" | "raw-material"
  status: "active" | "inactive"
  is_campaigned_product: boolean
  payment_option: "partial-payment" | "full-payment" | "no-payment"
  partial_payment_amount: number
  is_add_to_cart: boolean
  offer_products: {
    title: string
    description: string
    offer_type: "percentage" | "value" | "free_delivery"
    value: number
    validity: number
    products: [ObjectId]
    offer_image: string
  }
}
```

#### 5. **Product Variant (ProductVariant)**
Related to product attributes (size, color, etc.)

#### 6. **Role (Role)**
[`src/features/admin/role/schema/role.schema.ts`](src/features/admin/role/schema/role.schema.ts)

```typescript
{
  role_name: string (unique)
  permissions: [ObjectId] (ref: Permission)
  slug: string (unique)
  status: "active" | "inactive"
}
```

#### 7. **Permission (Permission)**
[`src/features/admin/permission/schema/permission.schema.ts`](src/features/admin/permission/schema/permission.schema.ts)

```typescript
{
  feature_name: string
  permission_code: string (unique)
  permission: string
}
```

#### 8. **FollowUp (Follow-up)**
[`src/features/admin/followups/schema/followUpSchema.ts`](src/features/admin/followups/schema/followUpSchema.ts)

```typescript
{
  customer_id: ObjectId (ref: Customer)
  phone: string
  schedule_date: Date
  delivered_at: Date
  status: "listed" | "contacted" | "converted" | "cancelled" | "skipped"
  
  // Assignment
  assigned_to: ObjectId (ref: Admins)
  assigned_at: Date
  
  // Order Reference
  order_id: ObjectId (ref: Order)
  order_items: [ObjectId] (ref: OrderItem)
  
  // Tags
  tag: ObjectId (ref: CustomerTag)
  
  // Notes
  notes: [{
    text: string
    added_by: ObjectId (ref: Admins)
    added_at: Date
  }]
  
  // Skip Feature
  skip_followup: boolean
  skip_reason: string
  skip_date: Date
  skip_created_by: ObjectId (ref: Admins)
  
  // Birthday Follow-up
  is_birthday_followup: boolean
  birthday_alert_sent: boolean
  birthday_alert_date: Date
  days_until_birthday: number
  
  // SMS
  sms_status: "pending" | "sent" | "failed"
  sms_sent_at: Date
}
```

#### 9. **Category (Category)**
```typescript
{
  name: string
  slug: string
  logo: string
  description: string
  status: "active" | "inactive"
}
```

#### 10. **Cart (Cart)**
```typescript
{
  customer_id: ObjectId
  items: [{
    product_id: ObjectId
    variant_id: ObjectId
    quantity: number
  }]
}
```

#### 11. **Order Status (OrderStatus)**
[`src/features/admin/generalSettings/orderStatus/schema/orderStatusSchema.ts`](src/features/admin/generalSettings/orderStatus/schema/orderStatusSchema.ts)

Stores administrator-defined order statuses. The immutable `slug` is saved on orders, while `acts_as` maps a custom status to an existing business-behavior category.

```typescript
{
  name: string                 // Unique display label; renameable
  slug: string                 // Immutable snake_case value stored on orders
  color: string                // Hex badge color
  icon: string                 // Optional emoji/icon
  acts_as: string              // Built-in behavior category
  available_from: [string]     // Allowed inbound transitions
  transitions_to: [string]     // Allowed outbound transitions
  sort_order: number
  is_active: boolean
  is_system: boolean           // false for administrator-created statuses
  usage_count: number
  createdAt: Date
  updatedAt: Date
}
```

The registry merges active custom statuses with built-in statuses. Inactive custom statuses remain resolvable for historical orders, while unknown values receive a neutral, prettified fallback label.

### Additional Models

- **Attribute/AttributeItem** - Product attributes
- **Purchase/PurchaseItem** - Inventory purchase
- **StockAdjustment** - Stock adjustments
- **HighlightProduct/HighlightProductType** - Featured products
- **HeroSection** - Homepage hero sections
- **SocialLink** - Social media links
- **FAQ** - Frequently asked questions
- **Income/Expense** - Cashbook entries
- **SMTPConfig** - Email configuration
- **AgentConfig/AgentRoleHistory/MonthlyIncentiveReport** - Agent incentives
- **EchoReachSettings/EchoReachIVRCall/EchoReachProductVoice** - IVR integration
- **CourierCredential** - Courier API credentials
- **TrackingHistory** - Order tracking history

---

## API Routes

### Admin APIs (`/api/admin/`)

#### Authentication
- `POST /api/admin/auth/login` - Admin login
- `GET /api/admin/auth/me` - Get current admin

#### Dashboard
- `GET /api/admin/dashboard` - Dashboard statistics

#### Orders
- `GET /api/admin/orders` - List orders with filters
- `GET /api/admin/orders/[id]` - Get order details
- `POST /api/admin/orders` - Create order
- `PUT /api/admin/orders/[id]` - Update order
- `DELETE /api/admin/orders/[id]` - Delete order
- `POST /api/admin/orders/bulk-update` - Bulk update orders
- `POST /api/admin/order-management/create` - Create order from dashboard
- `GET /api/admin/order-management/orders/incomplete-orders` - Incomplete orders

#### Products
- `GET /api/admin/products` - List products
- `GET /api/admin/products/[id]` - Get product
- `POST /api/admin/products` - Create product
- `PUT /api/admin/products/[id]` - Update product
- `DELETE /api/admin/products/[id]` - Delete product

#### Customers
- `GET /api/admin/customers` - List customers
- `GET /api/admin/customers/[id]` - Get customer
- `POST /api/admin/customers` - Create customer
- `PUT /api/admin/customers/[id]` - Update customer
- `DELETE /api/admin/customers/[id]` - Delete customer

#### Categories & Brands
- `GET /api/admin/category` - List categories
- `POST /api/admin/category` - Create category
- `PUT /api/admin/category/[id]` - Update category
- `GET /api/admin/brands` - List brands
- `POST /api/admin/brands` - Create brand

#### POS
- `GET /api/admin/pos-sessions` - Get POS sessions
- `POST /api/admin/pos-sessions` - Create POS session
- `POST /api/admin/pos-orders` - Create POS order

#### Inventory
- `GET /api/admin/suppliers` - List suppliers
- `POST /api/admin/purchase` - Create purchase
- `POST /api/admin/stock-adjustment` - Adjust stock

#### Reports
- `GET /api/admin/reports/products` - Product reports
- `GET /api/admin/reports/employee-activities` - Employee activities
- `GET /api/admin/reports/employee-performance` - Employee performance
- `GET /api/admin/reports/summary` - Summary reports

#### Cashbook
- `GET /api/admin/incomes` - List incomes
- `POST /api/admin/incomes` - Add income
- `GET /api/admin/expenses` - List expenses
- `POST /api/admin/expenses` - Add expense

#### Follow-ups
- `GET /api/admin/followups` - List follow-ups with filters
- `POST /api/admin/followups/auto-create` - Auto create follow-ups
- `GET /api/admin/followups/auto-create/verify` - Verify orders needing follow-ups
- `GET /api/admin/followups/birthday-check` - Get upcoming birthdays
- `POST /api/admin/followups/birthday-check` - Manual birthday follow-up creation
- `GET /api/admin/followups/birthday-cron` - Optional authenticated birthday diagnostics (not required by production automation)
- `POST /api/admin/followups/birthday-cron` - Optional authenticated manual fallback (no scheduled caller required)
- `POST /api/admin/followups/bulk` - Bulk operations
- `GET /api/admin/followups/bulk` - Get bulk operations info
- `GET /api/admin/followups/[id]` - Get follow-up details
- `PATCH /api/admin/followups/[id]` - Update follow-up tag
- `POST /api/admin/followups/[id]/skip` - Skip follow-up
- `DELETE /api/admin/followups/[id]/skip` - Restore skipped follow-up

#### Settings
- `GET /api/admin/supports` - List support tickets
- `POST /api/admin/supports` - Create support ticket
- `GET /api/admin/order-statuses` - List custom statuses with live usage information
- `POST /api/admin/order-statuses` - Create a custom order status
- `PUT /api/admin/order-statuses/[id]` - Update a custom status (slug remains immutable)
- `DELETE /api/admin/order-statuses/[id]` - Delete an unused custom status; blocked when orders use it
- `GET /api/admin/order-statuses/usage?id=...|slug=...` - Get the live order usage count
- `GET /api/admin/order-statuses/active` - Get the merged built-in/custom registry for admin order interfaces

### Customer APIs (`/api/customer/`)

- `POST /api/customer/auth/login` - Customer login
- `POST /api/customer/auth/google-signin` - Google sign-in
- `GET /api/customer/offers` - Get customer offers
- `GET /api/customer/stats` - Customer statistics

### Public APIs

- `GET /api/products` - Public product list
- `GET /api/products/[slug]` - Product details
- `GET /api/categories` - Public categories
- `GET /api/brands` - Public brands
- `GET /api/campaigns` - Active campaigns
- `POST /api/cart` - Cart operations
- `POST /api/order` - Create order
- `POST /api/payment/*` - Payment processing
- `GET /api/track-order` - Track order

---

## Admin Modules

### 1. **Dashboard**
- Key metrics (orders, revenue, customers)
- Order status breakdown
- Recent orders list
- Profit/Loss display
- Graph visualizations

### 2. **Order Management**
- Create order manually
- Order list with advanced filtering
- Order details and editing
- Status updates
- Custom status tabs, filters, badges, and single/bulk status updates
- Server-enforced transition hierarchy shared with the admin UI and IVR flows
- COD change requests
- Return collection
- Incomplete orders handling
- Print invoices/barcodes
- Bulk operations
- **Bump Order Tracking** - Track orders created from Quick Order Dialog
- **Cross-sell Order Tracking** - Track orders with additional products
- **Sell Type Filtering** - Filter orders by bump, cross-sell, or all types

### 3. **POS (Point of Sale)**
- Session-based POS
- Quick product search
- Cart management
- Immediate payment processing
- Receipt printing

### 4. **Product Management**
- **Categories**: Hierarchical category management
- **Brands**: Brand management
- **Attributes**: Product attributes (size, color, etc.)
- **Products**: Full CRUD with variants
- **Highlight Products**: Featured product management

### 5. **Inventory Management**
- **Suppliers**: Supplier database
- **Purchase**: Purchase orders
- **Stock Adjustment**: Manual stock corrections
- **Manufacture**: Production tracking
- **Return Purchase**: Purchase returns

### 6. **Customer Management**
- Customer database
- Order history per customer
- Blocked customers management
- Whitelisted customers
- Customer tags
- **Follow-ups** (Enhanced with comprehensive features)

### 6.1. **Follow-up Management System** ✅
- **Auto Follow-up Creation** - All delivered orders automatically create follow-ups
- **Birthday Tracking** - DOB field in customer profiles with automated birthday alerts
- **Enhanced Follow-up Management** - Skip feature, detailed notes, customer notes, tagging
- **Smart Notifications** - Birthday alerts 3 days before, employee and admin notifications
- **Advanced Search** - Search by customer name, mobile number, invoice/order number
- **Bulk Operations** - Transfer, status updates, tag management
- **Comprehensive Filtering** - Skip status, birthday type, date ranges, employee assignment
- **Order References** - Direct links to orders from follow-ups
- **Status Management** - listed, contacted, converted, cancelled, skipped
- **Assignment System** - Round-robin or manual employee assignment
- **SMS Integration** - Send SMS notifications for follow-ups
- **Details Modal** - Comprehensive follow-up information view
- **Skip/Restore** - Mark follow-ups as skipped with reasons
- **Cron-free Birthday Automation** - The next annual reminder is persisted on DOB update and repaired from the authenticated follow-up read path
- **Alert Management** - Track all notifications with delivery status

**Follow-up Features:**
- Automatic creation on order delivery/completion (3-day default schedule)
- Birthday follow-ups are persisted with a schedule exactly 3 days before the customer's next birthday
- Deterministic IDs and atomic upserts prevent duplicates across webhook retries and multiple app replicas
- Employee assignment with round-robin option
- Comprehensive search with MongoDB $or queries
- Pagination reset on filter changes
- No assigned_to requirement (follow-ups for all delivered orders)
- DOB updates immediately create/recreate the next reminder for the editing admin/agent
- Authenticated, throttled reconciliation repairs legacy/missed order and birthday follow-ups
- No DigitalOcean cron, `CRON_API_KEY`, `BIRTHDAY_CRON_ENABLED`, `BIRTHDAY_CRON_DAYS_AHEAD`, or `BIRTHDAY_CRON_TIMEZONE` configuration is required
- Debug scripts for troubleshooting

**API Endpoints:**
- `POST /api/admin/followups/auto-create` - Manual/bulk follow-up creation
- `GET /api/admin/followups/birthday-check` - Get upcoming birthdays
- `POST /api/admin/followups/birthday-cron` - Optional authenticated manual/diagnostic fallback
- `POST /api/admin/followups/bulk` - Bulk operations (create, transfer, update-status, add-tags, remove, export)
- `POST /api/admin/followups/[id]/skip` - Skip follow-up
- `DELETE /api/admin/followups/[id]/skip` - Restore skipped follow-up
- `GET /api/admin/followups/[id]` - Get follow-up details
- `PATCH /api/admin/followups/[id]` - Update follow-up tag

**Documentation:**
- [Follow-up System Upgrade](./FOLLOW_UP_SYSTEM_UPGRADE.md) - Complete feature documentation
- [Follow-up Testing Guide](./FOLLOW_UP_TESTING_GUIDE.md) - Testing procedures and scripts
- [Cron-free Follow-up Automation](./docs/FOLLOW_UP_AUTOMATION.md) - Runtime behavior and production setup

### 7. **Employee Management**
- **Admins**: Admin user management
- **Employee Requests**: Registration/approval workflow
- **Roles & Permissions**: Role-based access control

### 8. **Agent Incentive**
- **Reports**: Monthly incentive reports
- **Settings**: Commission configuration
- Agent role assignment (CS/TS)

### 9. **Reports**
- Products report
- Employee activities
- Employee performance
- Summary reports
- Daily sales tracking

### 10. **Promotion Management**
- **Coupons**: Discount coupon management
- **Campaign**: Campaign management
- Campaign-product associations

### 11. **Cashbook**
- Cash in hand tracking
- Income entries
- Expense entries
- Financial summaries

### 12. **Support**
- Support ticket management
- Customer inquiries
- Ticket categories

### 13. **Fraud Checker**
- Suspicious order detection
- IP/mobile blocking
- Duplicate order checking

### 14. **Daily Profit & Loss**
- Daily revenue calculation
- Expense tracking
- Profit/loss reporting
- Email reports

### 15. **Settings**
Multiple setting categories:
- General settings
- Order limiter configuration
- Payment gateway settings
- Delivery/courier settings
- SMS configuration
- Email settings
- Courier credentials
- Invoice settings
- Site settings
- Import settings
- IVR settings
- Security settings
- Order status settings (name, color, icon, behavior, transitions, ordering, and active state)

### 16. **Content Management**
- Navbar menu management
- Hero sections
- Social links
- Static pages
- FAQ management

### 17. **IVR Dashboard**
- IVR call tracking
- Product voice assignments
- EchoReach integration

### 18. **Facebook Ad Tracking**
- Automatic tracking via URL parameters
- View Facebook campaign data in order list
- Filter orders by Facebook campaign/ad IDs
- Manual entry for phone/POS orders
- Campaign performance analysis
- ROI calculation support

---

## Client Features

### 1. **Landing Page**
- Hero sections
- Campaign products
- Featured brands
- Product categories
- Special offers

### 2. **Product Catalog**
- Product listing with filters
- Category browsing
- Brand pages
- Search functionality
- Product detail pages with variants

### 3. **Shopping Cart**
- Add/remove items
- Quantity adjustment
- Coupon application
- Price calculation

### 4. **Checkout**
- Guest checkout
- Customer login checkout
- Multiple payment options
- Delivery address
- Order confirmation
- Facebook ad tracking attribution

### 5. **Customer Dashboard**
- Profile management
- Order history
- Order tracking
- Address book

### 6. **Order Tracking**
- Real-time status updates
- Courier tracking integration
- Status notifications

---

## Key Libraries & Utilities

### Permission System
- **Location**: [`src/lib/permissions/`](src/lib/permissions/)
- **Client**: `checkPermission.ts`
- **Server**: `server.ts`
- Usage:
```typescript
import { checkPermission } from "@/lib/permissions/checkPermission";

const canView = checkPermission("PRODUCT_VIEW");
```

### API Helper
- **Location**: [`src/lib/api.ts`](src/lib/api.ts)
- Provides standardized API calls with error handling

### Payment Integration
- **SSLCOMMERZ**: [`src/lib/payment/`](src/lib/payment/)
- Payment initiation and IPN handling

### SMS Service
- **Location**: [`src/features/admin/sms/utils/smsService.ts`](src/features/admin/sms/utils/smsService.ts)
- Template-based SMS
- Login notifications
- Order updates

### Email Service
- **Location**: [`src/features/admin/smtp/`](src/features/admin/smtp/)
- Nodemailer-based
- Template support

### Courier Integration
- **Steadfast**: API integration for booking/tracking
- **Pathao**: Courier service
- **EC**: Courier service
- **RedX**: Courier service

### Fraud Detection
- **Location**: [`src/lib/fraud-check/`](src/lib/fraud-check/)
- Duplicate order detection
- IP/mobile blocking
- Device fingerprinting

### Facebook Ad Tracking
- **Location**: [`src/lib/facebook-tracking/`](src/lib/facebook-tracking/)
- URL parameter parsing (utm_campaign, fbclid, etc.)
- Session storage management (30-minute expiry)
- Order attribution
- **Components**:
  - `FacebookTrackingInitializer` - Root component for capturing tracking data
  - `FacebookTrackingBadge` - Display tracking info in order list
  - `FacebookTrackingFilter` - Filter orders by tracking IDs
  - `FacebookTrackingEditor` - Manual entry/editing

### State Management (Zustand)
- **Cart Store**: [`src/store/cart-store.ts`](src/store/cart-store.ts)
- **Permission Store**: [`src/store/permission-store.ts`](src/store/permission-store.ts)
- **User Permission Store**: [`src/store/user-permission-store.ts`](src/store/user-permission-store.ts)
- **Order Status Store**: [`src/store/order-status-store.ts`](src/store/order-status-store.ts) - Cached merged status definitions and transitions

### Custom Order Status Registry

- **Server registry:** [`orderStatusRegistry.ts`](src/features/admin/generalSettings/orderStatus/lib/orderStatusRegistry.ts) merges built-in and custom definitions and caches the result.
- **Client registry:** [`useOrderStatuses.ts`](src/hooks/useOrderStatuses.ts) provides labels, colors, active options, and allowed transitions to admin components.
- **Transition safety:** Built-in rules cannot be weakened. Custom statuses may add permitted inbound and outbound edges, except from protected terminal built-in statuses.
- **Business behavior:** `acts_as` reuses safe built-in automation for completed, delivered, cancelled, returned, hold, pending, and processing behavior. Stock-sensitive courier and hand-delivery categories remain built-in-only.
- **Idempotency:** Completion-like timestamps, payments, SMS, counters, and follow-up creation are guarded so equivalent repeated updates do not run twice.
- **Graceful history:** Deactivation removes a status from active selectors without breaking old orders; historical labels and recovery transitions remain resolvable.
- **Integrations:** Single and bulk updates, order details, tabs, filters, IVR processing, webhook validation, formatters, and public order tracking consume the shared registry.
- **Permission:** Definition management requires `SETTINGS.ORDER_STATUS`; selecting custom statuses uses `ORDER.SINGLE_UPDATE_STATUS`.

---

## Environment Configuration

### Required Environment Variables

```env
# Database
MONGODB_URI=mongodb://...

# NextAuth
NEXTAUTH_SECRET=your-secret-key
NEXT_PUBLIC_BASE_URL=http://localhost:3000

# Super Admin Credentials
SUPERADMIN_MAIL=admin@example.com
SUPERADMIN_PASSWORD=secure-password

# Master Admin Credentials  
MASTERADMIN_MAIL=master@example.com
MASTERADMIN_PASSWORD=secure-password

# Security
BCRYPT_SALT_ROUNDS=12
JWT_SECRET=your-jwt-secret

# AWS S3
AWS_REGION=us-east-1
AWS_S3_BUCKET_NAME=your-bucket
AWS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_BUCKET_URL=https://bucket.s3.amazonaws.com

# SSLCOMMERZ
SSLCOMMERZ_MODE=test
# SSLCOMMERZ_STORE_ID=...
# SSLCOMMERZ_STORE_PASSWORD=...

# Google OAuth (optional)
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret

# IVR Configuration (optional)
IVR_ENABLED=false
IVR_API_KEY=your-api-key
IVR_SENDER_NUMBER=+1234567890
IVR_DEFAULT_LANGUAGE=en
IVR_BASE_URL=https://ivr-api.example.com
IVR_CONFIRM_TEXT_BN=আপনার অর্ডার নিশ্চিত করা হয়েছে
IVR_CONFIRM_TEXT_EN=Your order is confirmed
```

---

## Development Workflow

### Running the Project

```bash
# Development
npm run dev

# Production Build
npm run build
npm start

# Type Checking
npm run type-check

# Linting
npm run lint

# Formatting
npm run format
```

### Database Connection

The project uses MongoDB with connection pooling. Connection is established via:
- File: [`src/database/db.ts`](src/database/db.ts)
- Model registry: [`src/database/models.ts`](src/database/models.ts)

### Adding New Features

1. **Create Feature Structure**
```
src/features/admin/your-feature/
├── components/
├── lib/
├── schema/
├── types/
└── [feature].page.tsx
```

2. **Add API Route**
```
src/app/api/admin/your-feature/
├── route.ts
└── [id]/route.ts
```

3. **Update Permissions**
Add to [`src/features/admin/permission/lib/constants.ts`](src/features/admin/permission/lib/constants.ts)

4. **Add to Menu**
Update [`src/data/menuData.ts`](src/data/menuData.ts)

5. **Register Models**
Add to [`src/database/models.ts`](src/database/models.ts)

---

## Common Patterns

### API Response Format
```typescript
{
  success: boolean,
  data?: any,
  message?: string,
  error?: {
    message: string,
    code?: string
  }
}
```

### Permission-Guarded Component
```typescript
import { usePermissions } from "@/hook/usePermissions";

function MyComponent() {
  const { checkPermission } = usePermissions();
  
  if (!checkPermission("FEATURE_ACTION")) {
    return <AccessDenied />;
  }
  
  return <ProtectedContent />;
}
```

### Server-Side Permission Check
```typescript
import { checkServerPermission } from "@/lib/permissions/server";

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  const hasPermission = await checkServerPermission(
    session,
    "PERMISSION_CODE"
  );
  
  if (!hasPermission) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }
  
  // Proceed with request
}
```

### Database Query Pattern
```typescript
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";

export async function GET() {
  await connectToDatabase();
  
  const orders = await OrderModel
    .find({ order_status: "pending" })
    .populate("customer")
    .sort({ createdAt: -1 })
    .lean();
    
  return Response.json({ success: true, data: orders });
}
```

---

## Security Features

1. **Order Limiter**: Prevents spam orders
   - IP-based blocking
   - Device ID blocking
   - Phone number blocking
   - Configurable time windows

2. **Fraud Checker**: 
   - Duplicate detection
   - Suspicious patterns
   - Manual blocking tools

3. **Role-Based Access**: 
   - Granular permissions
   - Route-level protection
   - Component-level protection

4. **IP/Mobile Blocking**:
   - Manual IP blocking
   - Automatic blocking based on behavior

5. **Audit Logs**:
   - Activity tracking
   - Employee activity logs
   - Order change history

---

## Deployment Considerations

1. **Database Indexes**: Ensure proper indexes for performance
2. **File Uploads**: AWS S3 configuration required
3. **SMS Gateway**: Configure SMS provider
4. **Payment Gateway**: SSLCOMMERZ credentials
5. **Courier APIs**: Configure courier credentials
6. **Environment**: Set NODE_ENV appropriately
7. **NextAuth**: Configure session secret for production

---

## Future Enhancements (Based on Git Status)

Based on untracked files, HR Time Tracking system is being developed:
- HR management module
- Time tracking functionality
- Employee attendance

Loyalty program features also in development:
- Point redemption system
- Customer loyalty tiers

### Completed Features (Recent)

#### Product & Cart-Total Free Delivery System (v1.0 - September 3, 2026) ✅

The checkout supports two permanent free-delivery qualification rules:

- **Product-based:** An administrator can enable `free_delivery_eligible` on an individual product. If any eligible product is present, the flat delivery charge for the complete order is waived, including mixed carts.
- **Cart-total-based:** An administrator can enable a global minimum merchandise subtotal from **Settings → Delivery**. The threshold uses the subtotal after coupon/customer-offer discounts and applies to both delivery zones.
- Both rules are combined with OR logic. A qualifying rule sets the delivery charge to zero only once.
- These rules are intentionally separate from `offer_products.offer_type = "free_delivery"`. That existing value remains an earned customer gift generated after buying an offer-linked product.

**Admin controls:**

- Product add/edit pages contain a clearly labelled **Free delivery eligible** toggle.
- Delivery settings contain the global cart-total toggle and minimum amount.
- Existing products default to ineligible, and the global threshold defaults to disabled, so deployment requires no data migration.

**Checkout and cart behavior:**

- `POST /api/checkout/quote` recalculates qualification from current database products, variants, prices, delivery charges, and settings.
- Checkout refreshes the quote when products, quantities, discounts, or delivery location change.
- The shopping-cart sidebar refreshes qualification when cart contents or quantities change.
- Customers see a highlighted progress message and progress bar showing how much more is required, or a green confirmation explaining why delivery is free.

**Server enforcement:**

- Order creation runs the same centralized calculator again and does not rely on the browser to decide product/cart free-delivery eligibility.
- Product and variant identifiers, active product status, quantities, current prices, the configured threshold, and the selected active delivery zone are checked on the server.
- The submitted discounted subtotal is capped at the authoritative database subtotal before threshold evaluation.
- The existing earned customer free-delivery gift remains compatible through its separate order path.

**Primary implementation files:**

- [`src/lib/delivery/freeDelivery.ts`](src/lib/delivery/freeDelivery.ts) — centralized calculation and validation
- [`src/app/api/checkout/quote/route.ts`](src/app/api/checkout/quote/route.ts) — live customer quote API
- [`src/app/api/admin/delivery-settings/route.ts`](src/app/api/admin/delivery-settings/route.ts) — authenticated settings API
- [`src/features/admin/deliveryPartners/schema/deliverySettingsSchema.ts`](src/features/admin/deliveryPartners/schema/deliverySettingsSchema.ts) — singleton global configuration
- [`src/features/client/product/components/OrderForm.tsx`](src/features/client/product/components/OrderForm.tsx) — checkout feedback and totals
- [`src/features/client/cart/components/CartSidebar.tsx`](src/features/client/cart/components/CartSidebar.tsx) — sidebar qualification message and progress

#### Custom Order Status System (v1.0 - September 3, 2026) ✅

- Added Settings -> General -> Order Settings management UI for creating, editing, activating/deactivating, ordering, and safely deleting custom statuses.
- Added configurable display name, generated immutable slug, color, optional icon, `acts_as` behavior, `available_from`, and `transitions_to` rules.
- Added one merged registry for server validation and client selectors, preventing UI/API transition drift.
- Integrated custom statuses into order tabs and counts, table badges, filters, previous-status display, order details, single updates, and bulk updates.
- Migrated EchoReach IVR webhook and response processing to the effective transition registry.
- Added resolved labels to public order tracking so customers see the configured status name.
- Added safe behavior mapping while protecting stock-sensitive courier states and terminal built-in transitions.
- Added live usage checks and deletion protection; referenced statuses must be deactivated instead of deleted.
- Added inactive/unknown-status fallbacks so historical orders remain readable and can transition out safely.
- Added `SETTINGS.ORDER_STATUS` permission and safe-mode behavior that serves built-in statuses only.
- Verified feature-scoped TypeScript and whitespace/conflict checks. Full-project type/lint output may still contain unrelated pre-existing repository issues.

**Implementation reference:**
- [Custom Order Status implementation plan and technical design](./CUSTOM_ORDER_STATUS_PLAN.md)

#### Enhanced Follow-up Management System (v2.0 - January 22, 2025) ✅
**10 Phases Complete** - Comprehensive customer follow-up and relationship management
- **Phase 1:** Database Schema Updates
  - Added customer DOB field with indexes
  - Added follow-up skip feature fields
  - Added birthday tracking fields
  - Added order reference field
  - Created performance indexes

- **Phase 2:** Auto Follow-up Creation
  - Auto follow-ups on order delivery/completion
  - Duplicate detection
  - Activity logging
  - Batch operations support
  - Manual trigger API

- **Phase 3:** DOB Field in Order Details UI
  - DD/MM/YYYY auto-formatting
  - Date validation with visual feedback
  - Calendar icon for UX
  - Customer update API integration

- **Phase 4:** Birthday Follow-up Service
  - Next annual birthday occurrence is created when DOB is saved
  - Reminder schedule is exactly three days before the birthday
  - Existing incorrect birthday-day reminders are upgraded during reconciliation
  - Deterministic occurrence identity prevents duplicate yearly reminders

- **Phase 5:** Enhanced Follow-up Features
  - Skip/restore follow-up functionality
  - Comprehensive details modal
  - Tag management
  - Order reference display
  - Birthday indicators

- **Phase 6:** UI/UX Enhancements
  - Skip status filter (All/Active/Skipped)
  - Birthday type filter (All/Birthday/Regular)
  - Tag filter enabled
  - Order reference column
  - Enhanced table layout

- **Phase 7:** Cron-free Reconciliation & Notifications
  - Authenticated Follow-ups reads run throttled, idempotent reconciliation
  - Legacy/missed delivered and completed orders are repaired in bounded batches
  - Birthday reminders are pre-created for the next occurrence, so no daily scheduler is needed
  - Notification system (in-app, email, SMS)
  - Alert management schema
  - Delivery status tracking
  - The legacy cron endpoint remains only as an optional authenticated diagnostic/manual fallback

- **Phase 8:** API Endpoints
  - Bulk operations endpoint
  - 6 bulk operations (create, transfer, update-status, add-tags, remove, export)
  - Admin authentication middleware
  - Comprehensive documentation

- **Phase 9:** Testing & Migration
  - Birthday fields migration script
  - Unit test suite (22 tests)
  - Integration test suite (24 tests)
  - Performance testing framework
  - Pre-deployment checklist

- **Phase 10:** Search & Pagination Enhancements
  - Enhanced search (phone, customer name, invoice, order number)
  - MongoDB $or queries with regex matching
  - Pagination bug fix (resets to page 1 on filter change)
  - Removed assigned_to validation
  - Debug scripts for troubleshooting

**Documentation:**
- [Follow-up System Upgrade](./FOLLOW_UP_SYSTEM_UPGRADE.md)
- [Follow-up Testing Guide](./FOLLOW_UP_TESTING_GUIDE.md)

- **Facebook Ad Tracking** (v1.0.1 - August 21, 2026)
  - Automatic tracking via URL parameters
  - Session storage management
  - Admin filtering and editing capabilities
  - Fixed tracking in product checkout flows

- **Bump Order & Cross-sell Order Tracking** (v1.0 - August 22, 2026)
  - **Bump Orders**: Track orders created from Quick Order Dialog for offer products
  - **Cross-sell Orders**: Track orders with additional products added
  - **Visual Indicators**:
    - Purple "BUMP" badge with rocket icon for bump orders
    - Green "CROSS" badge for cross-sell orders
    - Badges display in OrderDetailsTable Customer column
    - Badges display in OrderDetailsPage
  - **Parent Order Navigation**: Click bump badge to navigate to parent order
  - **Sell Type Filtering**: Filter orders by All/Bump/Cross in order management
  - **Database Fields**:
    - `is_bump_order: boolean` - Marks bump orders
    - `parent_order_id: ObjectId` - References parent order
    - `has_additional_products: boolean` - Marks cross-sell orders
    - `sale_type: string` - "cs_sell", "ts_sell", "normal", etc.
  - **API Updates**:
    - Parent order lookup in aggregation pipeline
    - ObjectId conversion fix for Mongoose populate behavior
    - Sell type filters applied in earlyMatchStage for performance
  - **Components**:
    - `BumpOrderBadge` - New component for displaying bump order badge
    - Sell type filter in FilterComponent
    - Updated type definitions

**Documentation:**
- [Bump & Cross Order Tracking](./docs/BUMP_CROSS_ORDER_TRACKING.md) - Complete feature documentation

---

## Support & Maintenance

### Key Contact Points
- Database issues: Check [`src/database/db.ts`](src/database/db.ts)
- Auth issues: Check [`src/lib/authOptions.ts`](src/lib/authOptions.ts)
- Permission issues: Check [`src/features/admin/permission/lib/constants.ts`](src/features/admin/permission/lib/constants.ts)
- API issues: Check relevant route in [`src/app/api/`](src/app/api/)

### Common Issues
1. **Cloudflare 502 errors**: Often due to JWT token size - reduce session data
2. **Database connection**: Check MONGODB_URI and connection pooling
3. **Permission denied**: Verify user has required permissions in Role
4. **File upload fails**: Check AWS S3 configuration

---

*Documentation generated on August 15, 2026*
*Last updated: September 4, 2026 - Follow-up automation no longer requires cron jobs or cron environment variables*
