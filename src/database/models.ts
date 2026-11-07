// Centralized model registration
// This file ensures all models are registered before they are used

// Import all models to ensure they are registered
import { AttributeModel } from "@/features/admin/attributes/schema/attribute.schema";
import { AttributeItemModel } from "@/features/admin/attributes/schema/attributeItem.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { VariantAttributeModel } from "@/features/admin/products/schema/variantAttribute.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductComboModel } from "@/features/admin/products/schema/productCombo.schema";
import CategoryModel from "@/features/admin/categories/schema/categorySchema";
import { BrandModel } from "@/features/admin/brands/schema/brand.schema";
import { HeroSectionModel } from "@/features/admin/hero-section/schema/hero-section.schema";
import { PurchaseItemModel } from "@/features/admin/purchase/schema/purchaseItemSchema";
import { PurchaseModel } from "@/features/admin/purchase/schema/purchaseSchema";
import { StockAdjustmentItemModel } from "@/features/admin/stock-adjustment/schema/stockAdjustmentItemModel";
import { HighlightProductTypeModel } from "@/features/admin/highlight-products/schema/highlightProductType.schema";
import { HighlightProductModel } from "@/features/admin/highlight-products/schema/highlightProduct.schema";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { TrackingHistoryModel } from "@/features/admin/orders/schema/trackingHistorySchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { OrderPaymentModel } from "@/features/admin/orders/schema/orderPaymentSchema";
import { SocialLinkModel } from "@/features/admin/content-management/schema/social-links.schema";
import {
  NavbarItemModel,
  SiteConfigModel,
} from "@/features/admin/content-management/schema/navbar.schema";
import { FAQModel } from "@/features/admin/faq/schema/faq.schema";
import { IncomeModel } from "@/features/admin/incomes/income/schema/income.schema";
import { ExpenseModel } from "@/features/admin/expenses/expense/schema/expense.schema";
import SMTPConfigModel from "@/features/admin/smtp/schema/smtp.schema";
import { TemplateSelectionModel } from "@/features/admin/theme/schema/templateSelectionSchema";
import { CustomerTagModel } from "@/features/admin/generalSettings/customerTag/schema/customerTagModel";
import { OrderStatusModel } from "@/features/admin/generalSettings/orderStatus/schema/orderStatusSchema";
import { FollowUpModel } from "@/features/admin/followups/schema/followUpSchema";
import { CartModel } from "@/features/client/cart/schema/cart.schema";
import { AgentConfigModel } from "@/features/admin/agent-incentive/schema/agentConfig.schema";
import { AgentRoleHistoryModel } from "@/features/admin/agent-incentive/schema/agentRoleHistory.schema";
import { MonthlyIncentiveReportModel } from "@/features/admin/agent-incentive/schema/monthlyReport.schema";
import { ManualIncentiveHistoryModel } from "@/features/admin/agent-incentive/schema/manualIncentiveHistory.schema";
import { EchoReachSettingsModel } from "@/features/admin/ivr/schema/echoReachSettings.schema";
import { EchoReachIVRCallModel } from "@/features/admin/ivr/schema/echoReachIVRCall.schema";
import { EchoReachProductVoiceModel } from "@/features/admin/ivr/schema/echoReachProductVoice.schema";
import { CourierCredentialModel } from "@/features/admin/courier-credentials/schema/courierCredential.schema";
import { AppointmentModel } from "@/features/admin/appointments/schema/appointment.schema";
import { SerialSettingModel } from "@/features/admin/appointments/schema/serialSetting.schema";

// ═══════════════════════════════════════════════════════════════
// 🆕 NEW: Support & Complaint System Models
// ═══════════════════════════════════════════════════════════════
// Import SupportTicketCategoryModel first (SupportModel depends on it)
import { SupportTicketCategoryModel } from "@/features/admin/support/supportTicketCategory/schema/supportTicketCategory.schema";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { ComplaintTeamModel } from "@/features/admin/support/complaintTeam/schema/complaintTeam.schema";
import { SLAConfigurationModel } from "@/features/admin/support/slaConfiguration/schema/slaConfiguration.schema";
import { EscalationChainModel } from "@/features/admin/support/complaint/escalationChain/schema/escalationChain.schema";

// ═══════════════════════════════════════════════════════════════
// 🆕 NEW: Follow-up System Alert Management
// ═══════════════════════════════════════════════════════════════
import { AlertModel } from "@/features/admin/followups/schema/alertSchema";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { StoreCredentialModel } from "@/features/admin/integrations/schema/storeCredential.schema";
import { StoreConnectionAttemptModel } from "@/features/admin/integrations/schema/storeConnectionAttempt.schema";
import { StoreWebhookModel } from "@/features/admin/integrations/schema/storeWebhook.schema";
import {
  ShopifyProductModel,
  ShopifyVariantModel,
  WooCommerceProductModel,
  WooCommerceVariationModel,
} from "@/features/admin/integrations/schema/channelCatalog.schema";
import {
  ShopifyProductMappingModel,
  WooCommerceProductMappingModel,
} from "@/features/admin/integrations/schema/channelProductMapping.schema";
import { ExternalCustomerIdentityModel } from "@/features/admin/integrations/schema/externalCustomerIdentity.schema";
import { IntegrationEventModel } from "@/features/admin/integrations/schema/integrationEvent.schema";
import { IntegrationJobModel } from "@/features/admin/integrations/schema/integrationJob.schema";
import { SyncCheckpointModel } from "@/features/admin/integrations/schema/syncCheckpoint.schema";

// ═══════════════════════════════════════════════════════════════
// Spin & Win Reward System Models
// ═══════════════════════════════════════════════════════════════
import { SpinCampaignModel } from "@/features/admin/spin-and-win/schema/spinCampaign.schema";
import { SpinRewardModel } from "@/features/admin/spin-and-win/schema/spinReward.schema";
import { SpinModel } from "@/features/admin/spin-and-win/schema/spin.schema";
import { CustomerRewardModel } from "@/features/admin/spin-and-win/schema/customerReward.schema";
import { DataRetentionRunModel } from "@/features/admin/data-retention/schema/dataRetentionRun.schema";

// Export all models for use in other files
export {
  DataRetentionRunModel,
  AttributeModel,
  AttributeItemModel,
  ProductVariantModel,
  VariantAttributeModel,
  ProductModel,
  ProductComboModel,
  CategoryModel,
  BrandModel,
  HeroSectionModel,
  PurchaseItemModel,
  PurchaseModel,
  StockAdjustmentItemModel,
  HighlightProductTypeModel,
  HighlightProductModel,
  OrderModel,
  OrderItemModel,
  TrackingHistoryModel,
  AdminModel,
  RoleModel,
  PermissionModel,
  CustomerModel,
  OrderPaymentModel,
  SocialLinkModel,
  NavbarItemModel,
  SiteConfigModel,
  FAQModel,
  IncomeModel,
  ExpenseModel,
  SMTPConfigModel,
  TemplateSelectionModel,
  CustomerTagModel,
  OrderStatusModel,
  FollowUpModel,
  CartModel,
  AgentConfigModel,
  AgentRoleHistoryModel,
  MonthlyIncentiveReportModel,
  ManualIncentiveHistoryModel,
  EchoReachSettingsModel,
  EchoReachIVRCallModel,
  EchoReachProductVoiceModel,
  CourierCredentialModel,
  AppointmentModel,
  SerialSettingModel,
  SupportTicketCategoryModel,
  SupportModel,
  ComplaintTeamModel,
  SLAConfigurationModel,
  EscalationChainModel,
  AlertModel,
  ConnectedStoreModel,
  StoreCredentialModel,
  StoreConnectionAttemptModel,
  StoreWebhookModel,
  WooCommerceProductModel,
  WooCommerceVariationModel,
  WooCommerceProductMappingModel,
  ShopifyProductModel,
  ShopifyVariantModel,
  ShopifyProductMappingModel,
  ExternalCustomerIdentityModel,
  IntegrationEventModel,
  IntegrationJobModel,
  SyncCheckpointModel,
  SpinCampaignModel,
  SpinRewardModel,
  SpinModel,
  CustomerRewardModel,
};

// This function ensures all models are registered
export function ensureModelsRegistered() {
  // The act of importing the models above ensures they are registered
  // This function can be called to explicitly ensure registration
  return {
    AttributeModel,
    AttributeItemModel,
    ProductVariantModel,
    VariantAttributeModel,
    ProductModel,
    ProductComboModel,
    CategoryModel,
    BrandModel,
    HeroSectionModel,
    PurchaseItemModel,
    PurchaseModel,
    StockAdjustmentItemModel,
    HighlightProductTypeModel,
    HighlightProductModel,
    OrderModel,
    OrderItemModel,
    TrackingHistoryModel,
    AdminModel,
    RoleModel,
    PermissionModel,
    CustomerModel,
    OrderPaymentModel,
    SocialLinkModel,
    NavbarItemModel,
    SiteConfigModel,
    FAQModel,
    IncomeModel,
    ExpenseModel,
    SMTPConfigModel,
    TemplateSelectionModel,
    CustomerTagModel,
    OrderStatusModel,
    FollowUpModel,
    CartModel,
    AgentConfigModel,
    AgentRoleHistoryModel,
    MonthlyIncentiveReportModel,
    ManualIncentiveHistoryModel,
    EchoReachSettingsModel,
    EchoReachIVRCallModel,
    EchoReachProductVoiceModel,
    CourierCredentialModel,
    AppointmentModel,
    SerialSettingModel,
    SupportTicketCategoryModel,
    SupportModel,
    ComplaintTeamModel,
    SLAConfigurationModel,
    EscalationChainModel,
    AlertModel,
    ConnectedStoreModel,
    StoreCredentialModel,
    StoreConnectionAttemptModel,
    StoreWebhookModel,
    WooCommerceProductModel,
    WooCommerceVariationModel,
    WooCommerceProductMappingModel,
    ShopifyProductModel,
    ShopifyVariantModel,
    ShopifyProductMappingModel,
    ExternalCustomerIdentityModel,
    IntegrationEventModel,
    IntegrationJobModel,
    SyncCheckpointModel,
    SpinCampaignModel,
    SpinRewardModel,
    SpinModel,
    CustomerRewardModel,
    DataRetentionRunModel,
  };
}
