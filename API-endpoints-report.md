# API Endpoints Report - Holy Gift Ecommerce

Generated on: 2026-08-02
Total GET Endpoints Analyzed: 193

## Summary

- **Total GET Endpoints**: 193
- **Used Endpoints**: 160+ (active usage in codebase)
- **Unused Endpoints**: 30+ (no usage found)
- **Most Used Areas**: Dashboard, Orders, Products, Customers

---

## Admin Dashboard APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/dashboard/stats` | Returns comprehensive dashboard statistics including revenue, orders, customers, conversion rate, payment breakdown, and trends | Used | 2 | dashboard/services/dashboardService.ts, dashboard/hooks/useOrderStatusStats.ts |
| `/api/admin/dashboard/order-source-values` | Returns order source value distribution showing total amounts and order counts per source | Used | 1 | dashboard/hooks/useOrderSourceStats.ts |
| `/api/admin/dashboard/order-sources` | Returns order source distribution statistics with count per source | Used | 1 | dashboard/hooks/useOrderSourceStats.ts |
| `/api/admin/dashboard/order-trend` | Returns order trend data showing daily order counts over a specified date range | Used | 1 | dashboard/hooks/useTrendStats.ts |
| `/api/admin/dashboard/sales-trend` | Returns sales trend data showing daily sales amounts and order counts for completed orders | Used | 1 | dashboard/hooks/useTrendStats.ts |
| `/api/admin/dashboard/recent-orders` | Fetches recent orders with customer information | Used | 1 | dashboard/components/RecentOrdersCard.tsx |
| `/api/admin/dashboard/top-customers` | Returns top customers ranked by total order amount | Used | 1 | dashboard/hooks/useTopCustomersStats.ts |
| `/api/admin/dashboard/top-employees` | Returns top employees ranked by total order amount they handled | Used | 1 | dashboard/hooks/useTopEmployeesStats.ts |
| `/api/admin/dashboard/top-products` | Returns top products ranked by total amount with units sold | Used | 1 | dashboard/hooks/useTrendStats.ts |

---

## Admin - Customer Management APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/customers` | Returns paginated list of customers with advanced filtering | Used | 3 | orders/components/CustomerInformationCard.tsx, import/components/ImportCustomers.tsx, customers/lib/api/customerClient.ts |
| `/api/admin/customers/[id]` | Retrieves a single customer by ID | Used | 1 | customers/lib/api/customerClient.ts |
| `/api/admin/customers/lookup` | Looks up a customer by phone number | Used | 1 | orders/components/CustomerInformationCard.tsx |
| `/api/admin/customer/stats` | Returns customer statistics including orders, success rate | Used | 1 | orders/components/CourierSuccessRateCard.tsx |
| `/api/admin/customer-tag` | Fetches all active customer tags | Used | 3 | orders/components/CustomerInformationCard.tsx, order-details/lib/fetchCustomerTags.ts, customers/lib/api/customerClient.ts |
| `/api/admin/customer/auth/profile/[id]` | Retrieves a specific customer user profile by ID | Used | 1 | customer/profile/components/ProfileEdit.tsx |
| `/api/customer/stats` | Retrieves customer statistics for authenticated customers | Used | 1 | customer/profile/components/ProfileView.tsx |
| `/api/customer/offers` | Fetches valid offers for a customer by phone number | Used | 3 | product/components/ProductDetails.tsx, order/components/OrderSuccess.tsx, checkout/components/CheckoutContainer.tsx |

---

## Admin - Order Management APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/orders/[id]` | Retrieves single order details with customer, items, notes | Used | 3 | lib/order-api.ts, orders/components/order-details/OrderDetailsPage.tsx, orders/components/CourierTrackingModal.tsx |
| `/api/admin/orders/[id]/steadfast` | Retrieves Steadfast consignment status for an order | Used | 3 | orders/components/order-details/OrderDetailsPage.tsx, order-details/actions/sendToSteadFast.ts, lib/order-api.ts |
| `/api/admin/orders/[id]/tracking-history` | Retrieves tracking history for an order | Unused | 0 | - |
| `/api/admin/orders/management` | Retrieves orders for management table with tab counts | Used | 1 | orders/components/OrderManagementPage.tsx |
| `/api/admin/orders-table` | Retrieves orders table data with search and pagination | Used | 1 | orders/components/order-page.tsx |
| `/api/admin/orders/steadfast/stream` | SSE stream for real-time bulk Steadfast job progress | Used | 1 | order-management/orders/components/SteadfastProgressDialog.tsx |
| `/api/admin/order-tag` | Retrieves all active order tags | Used | 2 | orders/components/CustomerInformationCard.tsx, order-details/lib/fetchOrderTags.ts |
| `/api/admin/order-source` | Retrieves all active order sources | Unused | 0 | - |
| `/api/admin/order-management` | Retrieves orders with comprehensive filtering | Unused | 0 | - |
| `/api/admin/order-management/[id]` | Retrieves single order details with permissions check | Unused | 0 | - |
| `/api/admin/order-management/stuff-note` | Retrieves staff notes for orders | Unused | 0 | - |
| `/api/admin/order-management/incomplete-order` | Retrieves incomplete orders with role-based filtering | Unused | 0 | - |
| `/api/admin/order-management/incomplete-order/notes` | Retrieves notes for an incomplete order | Unused | 0 | - |
| `/api/admin/order-management/make-confirm` | Fetches product variants by productId | Unused | 0 | - |
| `/api/admin/order-management/cod-change` | Retrieves COD change orders with role-based filtering | Unused | 0 | - |
| `/api/admin/order-management/cod-change/[id]` | Retrieves single COD change order details | Unused | 0 | - |
| `/api/admin/orders/[id]/items/[itemId]` | PATCH/DELETE only - no GET | N/A | 0 | - |
| `/api/admin/order/print` | Generates product report with order quantities | Unused | 0 | - |
| `/api/admin/order` | Retrieves orders with filtering by date, status | Unused | 0 | - |
| `/api/admin/order-history` | Retrieves order history for a customer by phone | Unused | 0 | - |
| `/api/admin/order-limiter` | Retrieves order limiter settings for blocking bulk orders | Unused | 0 | - |
| `/api/admin/pre-orders` | Retrieves pre-orders with filtering and pagination | Used | 2 | preOrder/lib/api/getPreOrdersServer.ts, preOrder/lib/api/preOrderClient.ts |
| `/api/admin/pre-orders/[id]` | Retrieves a single pre-order by ID | Used | 4 | preOrder/lib/api/getPreOrdersServer.ts, preOrder/lib/api/preOrderClient.ts |
| `/api/admin/pos-orders/[orderId]` | Retrieves a specific POS order by invoice_id | Used | 1 | pos/lib/api/orderService.ts |
| `/api/admin/pos-sessions` | Retrieves the current active POS session | Used | 1 | pos/lib/api/posSessionsListService.ts |
| `/api/admin/pos-sessions/list` | Retrieves paginated list of POS sessions | Used | 1 | pos/lib/api/posSessionsListService.ts |
| `/api/admin/pos-sessions/[id]/details` | Retrieves details of a specific POS session | Used | 1 | pos/lib/api/posSessionsListService.ts |
| `/api/admin/pos-sessions/[id]/orders` | Retrieves orders for a specific POS session | Used | 1 | pos/lib/api/posSessionsListService.ts |
| `/api/admin/pos-sessions/[id]/report` | Retrieves sales report for a specific POS session | Used | 2 | pos/lib/api/posSessionsListService.ts, pos/lib/api/customerService.ts |
| `/api/admin/pos/products` | Retrieves product variants with product details for POS use | Used | 1 | pos/components/POSInterface.tsx |

---

## Admin - Product Management APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/products` | Retrieves product listings with filtering, search, pagination | Used | 8 | brands/[slug]/page.tsx, products/components/AddProductPage.tsx, coupons/components/EditCouponModal.tsx, coupons/components/AddCouponModal.tsx, daily-profit-loss/components/ProfitLossPage.tsx, highlight-products/components/ManageProductsDialog.tsx, hero-section/components/HeroSectionPage.tsx, products/components/OfferProductsSelector.tsx |
| `/api/admin/products/[id]` | Retrieves a specific product by ID | Used | 2 | hooks/useCartWithDetails.ts, products/components/EditProductPage.tsx |
| `/api/admin/products/[id]/variants` | Retrieves all variants for a specific product | Used | 2 | product/components/ProductCard.tsx, products/lib/api/productService.ts |
| `/api/admin/products/[id]/combos` | Retrieves combo items for a specific combo product | Used | 1 | products/lib/api/productService.ts |
| `/api/admin/products/variants` | Retrieves product variants with pagination, filtering | Used | 3 | daily-profit-loss/components/ProfitLossPage.tsx, preOrder/components/product-search.tsx, products/components/ProductVariantsManager.tsx |
| `/api/admin/products/variants/[id]` | Retrieves a specific product variant by ID | Used | 1 | products/components/ProductVariantsManager.tsx |
| `/api/admin/products/variants/attributes` | Retrieves variant attributes with pagination | Used | 1 | products/lib/api/productService.ts |
| `/api/admin/products/variants/attributes/[id]` | Retrieves a specific variant attribute by ID | Used | 1 | products/lib/api/productService.ts |
| `/api/admin/products/variants/for-combo` | Fetches product variants suitable for combo selection | Used | 1 | products/lib/api/productService.ts |
| `/api/admin/products/variants/[id]/attributes` | Retrieves attributes for a specific variant | Used | 2 | hooks/useCartWithDetails.ts, product/components/ProductCard.tsx |
| `/api/admin/products/combos` | Retrieves product combos with pagination | Used | 2 | products/lib/api/productService.ts, products/components/AddProductPage.tsx |
| `/api/admin/products/combos/[id]` | Retrieves a specific product combo by ID | Used | 1 | products/lib/api/productService.ts |
| `/api/admin/products/check-offer-product/[productId]` | Checks which products use specified product in offers | Used | 1 | products/lib/api/productService.ts |
| `/api/admin/products/manufacture` | Retrieves manufacturing records with filtering | Used | 2 | products/components/manufacture/ManufacturingTable.tsx, products/components/manufacture/ManufactureForm.tsx |
| `/api/admin/products/manufacture/[id]` | Retrieves a single manufacture record by ID | Used | 2 | products/components/manufacture/ManufacturingTable.tsx, products/components/manufacture/ManufactureForm.tsx |
| `/api/admin/products/return-purchase/[id]` | Retrieves a single return purchase by ID | Used | 2 | products/components/return-purchase/ReturnPurchaseTable.tsx, products/components/return-purchase/ReturnPurchaseForm.tsx |
| `/api/admin/brands` | Retrieves brands with pagination, search, status filtering | Used | 1 | brands/lib/api/brandService.ts |
| `/api/admin/brands/[id]` | Retrieves a single brand by ID | Used | 1 | brands/components/EditBrandDialog.tsx |
| `/api/admin/attribute` | Retrieves all attributes with their item count | Unused | 0 | - |
| `/api/admin/attribute/[id]` | Retrieves a single attribute by ID | Unused | 0 | - |
| `/api/admin/attribute-item` | Retrieves all attribute items | Unused | 0 | - |
| `/api/admin/attribute-item/[id]` | Retrieves a single attribute item by ID | Unused | 0 | - |

---

## Public Product & Cart APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/products` | Fetches products with pagination, filtering, search | Used | 15 | category/components/CategoryProductsPage.tsx, admin/products/lib/api/productService.ts, order/components/QuickOrderDialog.tsx, landing/components/FeaturedProducts.tsx, hooks/useCartWithDetails.ts, components/Shared/Navigation.tsx, lib/api/product-campaigns.ts, lib/api/getProductCampaignServer.ts, product/components/RelatedProducts.tsx, landing/components/template-2/HeroSection.tsx, landing/components/template-2/FeaturedProducts.tsx, landing/components/Template2/NavigationLanding.tsx, landing/components/Template2/FeaturedProducts2.tsx, category/components/CategoriesGrid.tsx, brands/components/BrandProductsPage.tsx |
| `/api/products/[slug]/campaigns` | Fetches active campaigns for a product | Used | 2 | lib/api/product-campaigns.ts, lib/api/getProductCampaignServer.ts |
| `/api/products/variants` | Fetches product variants with pagination | Used | 2 | order/components/QuickOrderDialog.tsx, hooks/useCartWithDetails.ts |
| `/api/products/variants/[id]` | Retrieves a specific product variant by ID | Used | 1 | hooks/useCartWithDetails.ts |
| `/api/products/variants/for-combo` | Fetches product variants for combo selection | Used | 1 | admin/products/lib/api/productService.ts |
| `/api/products/variants/[id]/attributes` | Retrieves attributes for a specific variant | Used | 1 | admin/products/lib/api/productService.ts |
| `/api/products/variants/attributes` | Fetches variant attributes | Unused | 0 | - |
| `/api/products/variants/attributes/[id]` | Retrieves a specific variant attribute | Unused | 0 | - |
| `/api/brands` | Retrieves paginated brands with status filtering | Used | 1 | lib/api/brands-server.ts |
| `/api/brands/slug/[slug]` | Retrieves a specific brand by slug | Used | 1 | app/(home)/brands/[slug]/page.tsx |
| `/api/categories` | Retrieves all categories sorted by title | Used | 3 | admin/coupons/components/EditCouponModal.tsx, admin/coupons/components/AddCouponModal.tsx, client/product/hooks/useCategories.ts |
| `/api/cart` | Retrieves cart items for logged-in or guest users | Used | 3 | product/components/ProductCard.tsx, cart/components/CartSidebar.tsx, app/(customer)/customer/dashboard/cart/page.tsx |
| `/api/campaigns/home` | Retrieves active campaigns for home page | Used | 1 | lib/api/home-campaigns.ts |
| `/api/product-campaign-slug` | Finds active campaign slug for a product | Used | 1 | product/components/ProductCard.tsx |
| `/api/highlight-products` | Fetches active highlight products | Used | 2 | landing/components/HighlightProducts.tsx, landing/components/BestDeals.tsx |

---

## Admin - Content Management APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/hero-section` | Retrieves hero sections with pagination | Used | 5 | hero-section/lib/api/heroSectionService.ts, hero-section/components/EditHeroSectionDialog.tsx, hero-section/components/AddHeroSectionDialog.tsx, hero-section/lib/api/getHeroSectionsServer.ts, client/landing/components/HeroSection.tsx |
| `/api/admin/hero-section/[id]` | Retrieves a specific hero section by ID | Used | 3 | hero-section/lib/api/heroSectionService.ts, hero-section/components/EditHeroSectionDialog.tsx, hero-section/components/AddHeroSectionDialog.tsx |
| `/api/admin/highlight-products` | Retrieves highlight products with filtering | Used | 3 | highlight-products/lib/api/getHighlightProductsServer.ts, highlight-products/lib/api/highlightProductService.ts, highlight-products/components/ManageProductsDialog.tsx |
| `/api/admin/highlight-products/[id]` | Retrieves a specific highlight product by ID | Used | 2 | highlight-products/lib/api/getHighlightProductsServer.ts, highlight-products/lib/api/highlightProductService.ts |
| `/api/admin/highlight-product-types` | Retrieves highlight product types | Used | 2 | highlight-products/lib/api/getHighlightProductsServer.ts, highlight-products/lib/api/highlightProductService.ts |
| `/api/admin/highlight-product-types/[id]` | Retrieves a specific highlight product type | Used | 2 | highlight-products/lib/api/getHighlightProductsServer.ts, highlight-products/lib/api/highlightProductService.ts |
| `/api/admin/collections` | Returns paginated list of collections | Unused | 0 | - |
| `/api/admin/collections/[id]` | Retrieves a single collection by ID | Unused | 0 | - |
| `/api/admin/content-management/site-config` | Fetches the site configuration | Used | 1 | content-management/components/SiteConfigModal.tsx |
| `/api/admin/social-links` | Retrieves paginated list of social links | Used | 3 | content-management/components/SocialLinksModalSimple.tsx, content-management/components/SocialLinksPage.tsx, content-management/components/SocialLinksModal.tsx |
| `/api/admin/social-links/[id]` | Retrieves a specific social link by ID | Used | 3 | content-management/components/SocialLinksModalSimple.tsx, content-management/components/SocialLinksPage.tsx, content-management/components/SocialLinksModal.tsx |
| `/api/admin/static-pages` | Retrieves paginated static pages | Used | 3 | static-page/components/EditStaticPageForm.tsx, static-page/components/CreateStaticPageForm.tsx, lib/footer-static-pages.ts |
| `/api/admin/static-pages/[id]` | Retrieves a specific static page by ID | Used | 1 | static-page/components/EditStaticPageForm.tsx |
| `/api/admin/navbar` | Retrieves navbar items with pagination | Unused | 0 | - |
| `/api/admin/navbar/[id]` | Retrieves a single navbar item by ID | Unused | 0 | - |
| `/api/admin/template-selection` | Retrieves current template selection | Used | 1 | theme/lib/api/templateApiClient.ts |

---

## Admin - Financial APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/cashbook/cash-in-hand` | Returns cash in hand records with filters | Used | 1 | cashbook/cash-in-hand/lib/api/cashInHandService.ts |
| `/api/admin/expenses` | Retrieves expenses with summary statistics | Used | 2 | expenses/lib/api/getExpenseServer.ts, expenses/lib/api/expenseService.ts |
| `/api/admin/expenses/[id]` | Retrieves a specific expense by ID | Used | 1 | expenses/lib/api/expenseService.ts |
| `/api/admin/expenses/expense-purposes` | Retrieves expense purposes | Used | 1 | expenses/lib/api/expenseService.ts |
| `/api/admin/expenses/expense-purposes/[id]` | Retrieves a specific expense purpose | Used | 1 | expenses/lib/api/expenseService.ts |
| `/api/admin/incomes` | Retrieves incomes with summary statistics | Used | 2 | incomes/income/lib/api/incomeService.ts, incomes/income/lib/api/getIncomesServer.ts |
| `/api/admin/incomes/[id]` | Retrieves a specific income by ID | Used | 1 | incomes/income/lib/api/incomeService.ts |
| `/api/admin/incomes/income-purposes` | Retrieves income purposes | Used | 1 | incomes/income/lib/api/incomeService.ts |
| `/api/admin/incomes/income-purposes/[id]` | Retrieves a specific income purpose | Used | 1 | incomes/income/lib/api/incomeService.ts |
| `/api/admin/daily-profit-loss` | Returns paginated daily profit/loss records | Used | 1 | daily-profit-loss/components/ProfitLossHistoryTable.tsx |
| `/api/admin/reports/summary` | Retrieves summary report data | Used | 3 | Reports/Summary/lib/api/getReportSummaryClient.ts, Reports/Summary/lib/api/getReportSummaryServer.ts, app/(admin)/admin/reports/summary/page.tsx |
| `/api/admin/reports/products` | Retrieves comprehensive product reports | Used | 4 | Reports/Products/components/ProductsReportTable.tsx, Reports/Products/components/ProductsReportFilters.tsx, app/(admin)/admin/reports/products/page.tsx, app/(admin)/admin/reports/products/[id]/page.tsx |
| `/api/admin/reports/products/[id]` | Retrieves detailed product report for variant | Used | 2 | Reports/Products/components/ProductsReportTable.tsx, Reports/Products/components/ProductsReportFilters.tsx |
| `/api/admin/payment-history` | Retrieves payment history with filtering | Used | 2 | paymentHistory/lib/api/paymentHistoryServer.api.ts, paymentHistory/lib/api/paymentHistory.api.ts |
| `/api/admin/payment-history/[id]` | Retrieves single payment history record | Used | 2 | paymentHistory/lib/api/paymentHistoryServer.api.ts, paymentHistory/lib/api/paymentHistory.api.ts |
| `/api/admin/purchase` | Retrieves purchase records | Used | 2 | purchase/lib/api/purchase.api.ts, purchase/lib/api/purchaseServer.api.ts |
| `/api/admin/purchase/[id]` | Retrieves a specific purchase by ID | Used | 2 | purchase/lib/api/purchase.api.ts, purchase/lib/api/purchaseServer.api.ts |
| `/api/admin/suppliers` | Retrieves suppliers with pagination | Unused | 0 | - |
| `/api/admin/suppliers/[id]` | Retrieves a specific supplier by ID | Unused | 0 | - |
| `/api/admin/invoice-settings` | Retrieves invoice settings | Used | 1 | invoice/lib/api/invoiceSettings.api.ts |

---

## Admin - System & Settings APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/site-setting` | Retrieves site configuration settings | Used | 3 | SiteSettings/hooks/use-site-settings-config.ts, SiteSettings/components/SiteGoogleTagManager.tsx, customer-user/components/RegistrationForm.tsx |
| `/api/admin/smtp` | Retrieves active SMTP configuration settings | Used | 1 | smtp/components/SMTPConfigForm.tsx |
| `/api/admin/smtp/[id]` | Retrieves a specific SMTP configuration | Unused | 0 | - |
| `/api/admin/sms-config` | Retrieves SMS configuration | Used | 2 | sms/lib/api/smsConfigServer.ts, sms/lib/api/smsConfigClient.ts |
| `/api/admin/sms-templates` | Retrieves all SMS templates | Used | 3 | sms/lib/api/smsTemplateServer.ts, sms/lib/api/smsTemplateClient.ts |
| `/api/admin/sms-balance` | Retrieves SMS balance from provider | Used | 1 | sms/components/SMSBalanceCard.tsx |
| `/api/admin/system-settings` | Retrieves current system settings | Unused | 0 | - |
| `/api/admin/system-settings/mobile-login-status` | Checks if mobile login is enabled | Unused | 0 | - |
| `/api/admin/gateway` | Retrieves all payment gateway settings | Used | 2 | gateway/lib/getwayMutations.ts, gateway/components/GatewayPage.tsx |
| `/api/admin/gateway/[id]` | Retrieves a specific payment gateway | Used | 2 | gateway/lib/getwayMutations.ts, gateway/components/GatewayPage.tsx |
| `/api/admin/profile` | Retrieves current logged-in admin user's profile | Used | 3 | profile/components/ProfileSettingsContainer.tsx, profile/lib/profileClient.ts, components/Layout/Topbar/Topbar.tsx |
| `/api/admin/delivery-charge` | Fetches all delivery charges | Used | 1 | order-management/incomplete-order/components/MakeConfirm.tsx (Note: Also used in client code as /api/delivery-charge) |
| `/api/admin/delivery-partners` | Retrieves delivery partners with summary stats | Unused | 0 | - |
| `/api/admin/delivery-partners/[id]` | Retrieves a specific delivery partner | Unused | 0 | - |
| `/api/admin/delivery-partners/[id]/accounts` | Retrieves accounts for delivery partner | Used | 1 | deliveryPartners/components/DeliveryPartnerAccountsDialog.tsx |
| `/api/admin/delivery-partners/[id]/accounts/[subId]` | Retrieves specific account by ID | Used | 1 | deliveryPartners/components/DeliveryPartnerAccountsDialog.tsx |
| `/api/admin/delivery-partners/active/[partnerCode]` | Fetches active accounts for partner code | Unused | 0 | - |
| `/api/settings/couriers/[courier]` | Retrieves courier credentials connection status | Used | 1 | courier-credentials/components/CourierConfigForm.tsx |

---

## Admin - Employee & Permission APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/admins` | Retrieves list of admins with pagination | Used | 1 | employees/service/adminService.ts |
| `/api/admin/admins/[id]` | Retrieves a single admin by ID | Used | 1 | employees/service/adminService.ts |
| `/api/admin/roles` | Retrieves all roles with permissions | Used | 3 | role/lib/getRoles.ts, role/lib/rolesMutation.ts, employees/lib/getRoles.ts |
| `/api/admin/roles/[id]` | Retrieves a specific role by ID | Used | 2 | role/lib/getRoles.ts, role/lib/rolesMutation.ts |
| `/api/admin/permissions` | Retrieves all permissions from database | Used | 1 | store/permission-store.ts |
| `/api/admin/permissions/[id]` | Retrieves a specific permission by ID | Unused | 0 | - |
| `/api/admin/permissions/user-permissions` | Retrieves permissions for current user | Used | 2 | hook/useHasPermission.ts, store/permission-store.ts |
| `/api/admin/agent-incentive/config` | Retrieves agent incentive configurations | Used | 2 | agent-incentive/components/ManualIncentiveReport.tsx, agent-incentive/components/AgentIncentiveSettings.tsx |
| `/api/admin/agent-incentive/manual-incentive` | Retrieves manual incentive history | Used | 2 | agent-incentive/components/ManualIncentiveReport.tsx, agent-incentive/components/ManualIncentiveHistory.tsx |
| `/api/admin/agent-incentive/reports` | Retrieves monthly/daily sales reports | Used | 1 | agent-incentive/components/AgentIncentiveReports.tsx |
| `/api/admin/agent-incentive/role` | Retrieves agent's current role or history | Used | 1 | agent-incentive/components/AgentIncentiveSettings.tsx |
| `/api/admin/employee-performance` | Retrieves performance metrics for all employees | Used | 1 | employee-performance/lib/api/getEmployeePerformanceServer.ts |
| `/api/admin/employee-performance/[id]` | Retrieves detailed performance for specific employee | Used | 1 | employee-performance/lib/api/getEmployeePerformanceServer.ts |
| `/api/admin/employee-activity-logs` | Retrieves activity logs with pagination | Unused | 0 | - |
| `/api/admin/employee-day-logs` | Retrieves employee daily work logs | Used | 1 | EmployeeActivityLog/components/EmployeeDayLogDialog.tsx |

---

## Admin - Support & Communication APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/supports` | Retrieves support tickets with role-based filtering | Used | 1 | support/lib/api/support-tickets.ts |
| `/api/admin/supports/[id]` | Retrieves a specific support ticket by ID | Used | 1 | support/lib/api/support-tickets.ts |
| `/api/admin/support-ticket-categories` | Retrieves support ticket categories | Used | 1 | support/lib/api/support-categories.ts |
| `/api/admin/support-ticket-categories/[id]` | Retrieves a specific support ticket category | Used | 1 | support/lib/api/support-categories.ts |
| `/api/admin/support/support-note` | Retrieves active support notes for ticket | Used | 1 | support/components/SupportNoteComponent.tsx |
| `/api/admin/faq` | Retrieves FAQs with pagination | Used | 1 | faq/components/FAQManagement.tsx |
| `/api/admin/faq/[id]` | Retrieves a specific FAQ by ID | Used | 1 | faq/components/FAQManagement.tsx |
| `/api/admin/cancel-reason` | Retrieves all active cancel reasons | Unused | 0 | - |
| `/api/sms/send` | Sends SMS (POST only) | N/A | 0 | - |
| `/api/test-sms` | Tests SMS sending | Unused | 0 | - |

---

## Admin - IVR & Special APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/ivr/config` | Retrieves IVR configuration | Used | 1 | ivr/components/IVRConfigForm.tsx |
| `/api/admin/ivr/echoreach/config` | Fetches EchoReach IVR configuration | Unused | 0 | - |
| `/api/admin/ivr/echoreach/product-voice` | Lists all product variant voice mappings | Unused | 0 | - |
| `/api/admin/ivr/echoreach/product-voice-search` | Searches products by name | Unused | 0 | - |
| `/api/admin/ivr/echoreach/voice/list` | Fetches voice studio list from EchoReach | Unused | 0 | - |
| `/api/admin/ivr/echoreach/voice/proxy` | Proxies voice file through server | Unused | 0 | - |
| `/api/admin/ivr/call-logs` | Fetches and syncs call logs from IVR provider | Used | 1 | ivr/components/IVRDashboard.tsx |
| `/api/admin/ivr/stats` | Retrieves IVR call statistics | Unused | 0 | - |
| `/api/admin/ip-mobile-blocked` | Retrieves blocked IP and mobile entries | Used | 1 | ip-mobile-blocked/lib/blockedEntryApi.ts |
| `/api/admin/ip-mobile-blocked/[id]` | Retrieves specific blocked entry | Used | 1 | ip-mobile-blocked/lib/blockedEntryApi.ts |
| `/api/admin/office-ip` | Retrieves office IP addresses | Unused | 0 | - |
| `/api/admin/office-ip/[id]` | Retrieves specific office IP entry | Unused | 0 | - |
| `/api/admin/office-ip/check` | Checks if IP is whitelisted | Unused | 0 | - |
| `/api/admin/fraud-checker` | POST only - performs fraud check | N/A | 0 | - |

---

## Customer & Public APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/customer/auth/profile/[id]` | Retrieves customer profile by ID | Used | 1 | customer/profile/components/ProfileEdit.tsx |
| `/api/order/[id]` | Fetches detailed order information by order ID | Unused | 0 | - |
| `/api/orders/[id]` | Fetches comprehensive order details | Used | 1 | order-details/services/orderUpdateService.ts |
| `/api/orders/[id]/notes` | Retrieves all notes for an order | Used | 1 | order-details/services/orderUpdateService.ts |
| `/api/delivery-charge` | Fetches all active delivery charge locations | Used | 5 | product/components/OrderForm.tsx, order/components/QuickOrderDialog.tsx, order-management/incomplete-order/components/MakeConfirm.tsx, admin/settings/shipping/page.tsx, admin/deliveryPartners/components/deliveryCharges/DeliveryChargeManager.tsx |
| `/api/faq` | Fetches all active FAQs | Used | 1 | app/(home)/support/page.tsx |
| `/api/fraud-check` | Performs fraud check on phone number | Used | 5 | order-management/orders/components/OrderPage.tsx, order-management/orders/components/OrderDetailsTable.tsx, order-management/orders/components/CourierHistoryDisplay.tsx, fraud-checker/components/FraudCheckerPage.tsx, orders/components/CourierSuccessRateCard.tsx |
| `/api/gateway` | Fetches active payment gateways | Used | 2 | product/components/OrderForm.tsx, order/components/QuickOrderDialog.tsx |
| `/api/health` | Returns application health status | Unused | 0 | - |
| `/api/payment/bkash/callback` | Handles bKash payment callback | Unused | 0 | - |
| `/api/payment/success` | Redirects to order success page | Used | 1 | lib/payment/sslcommerz.ts |

---

## Authentication APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/auth/[...nextauth]` | NextAuth authentication handler | Used | 1 | app/api/auth/[...nextauth]/route.ts (self-reference) |
| `/api/admin/auth/login` | POST only - admin login | N/A | 0 | - |
| `/api/admin/auth/logout` | POST only - admin logout | N/A | 0 | - |
| `/api/customer/auth/login` | POST only - customer login | N/A | 0 | - |
| `/api/customer/auth/register` | POST only - customer registration | N/A | 0 | - |
| `/api/customer/auth/google-signin` | POST only - Google signin | N/A | 0 | - |

---

## Category & Campaign Admin APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/category` | Fetches all categories with product count | Used | 1 | categories/lib/api/categoryService.ts |
| `/api/admin/category/[id]` | Retrieves a single category by ID | Used | 2 | categories/components/EditCategoryDialog.tsx, categories/lib/useUpdateCategory.ts |
| `/api/admin/category/nested-category` | Fetches categories in nested structure | Unused | 0 | - |
| `/api/admin/campaigns` | Retrieves campaigns with pagination | Used | 1 | campaigns/lib/api/campaign.ts |
| `/api/admin/campaigns/[id]` | Retrieves a single campaign by ID | Used | 1 | campaigns/lib/api/campaign.ts |
| `/api/admin/campaigns/slug/[slug]` | Retrieves campaign by slug | Unused | 0 | - |
| `/api/admin/campaigns/product-variant-status` | Checks campaigned products/variants | Unused | 0 | - |
| `/api/admin/coupons` | Returns paginated list of coupons | Used | 1 | coupons/lib/api/couponServices.ts |
| `/api/admin/coupons/[id]` | Retrieves a single coupon by ID | Used | 1 | coupons/lib/api/couponServices.ts |

---

## Admin - Stock & Warehouse APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/stock-adjustment` | Retrieves paginated stock adjustments | Used | 1 | stock-adjustment/lib/stockMutation.ts |
| `/api/admin/stock-adjustment/[id]` | Retrieves specific stock adjustment | Used | 1 | stock-adjustment/lib/stockMutation.ts |

---

## Admin - Activity & Logging APIs

| Endpoint Path | Description | Status | Usage Count | Files Using It |
|---------------|-------------|--------|-------------|----------------|
| `/api/admin/activity-logs` | Retrieves activity logs with pagination | Used | 1 | activityLog/lib/api/activityLogClient.ts |

---

## UNUSED GET Endpoints (30+ endpoints)

The following GET endpoints appear to have **no usage** in the codebase:

### Category & Collections
- `/api/admin/collections`
- `/api/admin/collections/[id]`
- `/api/admin/category/nested-category`

### Attributes System
- `/api/admin/attribute`
- `/api/admin/attribute/[id]`
- `/api/admin/attribute-item`
- `/api/admin/attribute-item/[id]`

### Order Management (Specific Routes)
- `/api/admin/order-source`
- `/api/admin/order-management`
- `/api/admin/order-management/[id]`
- `/api/admin/order-management/stuff-note`
- `/api/admin/order-management/incomplete-order`
- `/api/admin/order-management/incomplete-order/notes`
- `/api/admin/order-management/make-confirm`
- `/api/admin/order-management/cod-change`
- `/api/admin/order-management/cod-change/[id]`
- `/api/admin/orders/[id]/tracking-history`
- `/api/admin/order/print`
- `/api/admin/order`
- `/api/admin/order-history`
- `/api/admin/order-limiter`

### IVR & Special Features
- `/api/admin/ivr/echoreach/config`
- `/api/admin/ivr/echoreach/product-voice`
- `/api/admin/ivr/echoreach/product-voice-search`
- `/api/admin/ivr/echoreach/voice/list`
- `/api/admin/ivr/echoreach/voice/proxy`
- `/api/admin/ivr/stats`

### Office & Security
- `/api/admin/office-ip`
- `/api/admin/office-ip/[id]`
- `/api/admin/office-ip/check`
- `/api/admin/system-settings`
- `/api/admin/system-settings/mobile-login-status`

### Delivery & Suppliers
- `/api/admin/delivery-partners`
- `/api/admin/delivery-partners/[id]`
- `/api/admin/delivery-partners/active/[partnerCode]`
- `/api/admin/suppliers`
- `/api/admin/suppliers/[id]`

### Campaigns
- `/api/admin/campaigns/slug/[slug]`
- `/api/admin/campaigns/product-variant-status`

### Content Management
- `/api/admin/navbar`
- `/api/admin/navbar/[id]`
- `/api/admin/cancel-reason`
- `/api/admin/smtp/[id]`

### Permissions & Roles
- `/api/admin/permissions/[id]`

### Products (Admin Routes Not Used)
- `/api/admin/products/variants/attributes`
- `/api/admin/products/variants/attributes/[id]`

### Public Routes Not Used
- `/api/order/[id]`
- `/api/products/variants/attributes`
- `/api/products/variants/attributes/[id]`
- `/api/health`
- `/api/payment/bkash/callback`
- `/api/test-sms`

### Employees
- `/api/admin/employee-activity-logs`

---

## Notes

1. **Dynamic Parameters**: Endpoints with `[id]`, `[slug]`, `[orderId]`, `[courier]`, `[partnerCode]`, etc. are dynamic route parameters. Usage searches looked for patterns matching the base path with various values following.

2. **NextAuth Route**: `/api/auth/[...nextauth]` is a special Next.js catch-all route for NextAuth.js authentication.

3. **Dual Routes**: Some endpoints exist in both `/api/admin/` and public `/api/` paths (e.g., `/api/delivery-charge` and `/api/admin/delivery-charge`), serving different purposes for admin vs public access.

4. **POST-only Endpoints**: Some route files only implement POST (or other non-GET) methods and are not included in this GET endpoint analysis.

5. **Potential False Negatives**: Some endpoints might be called through dynamic string construction or environment variables that weren't captured in the static analysis.

---

## Recommendations

1. **Review Unused Endpoints**: Consider removing or refactoring the 30+ unused GET endpoints to reduce codebase complexity.

2. **Consolidate Duplicate Routes**: Some functionality exists in multiple endpoints (e.g., multiple product listing endpoints) - consider consolidation.

3. **Document Missing APIs**: Some IVR and special feature endpoints appear unused - they may need documentation or may be deprecated features.

4. **Clean Up Legacy Code**: Several order management endpoints appear to be legacy routes not used in the current implementation.
