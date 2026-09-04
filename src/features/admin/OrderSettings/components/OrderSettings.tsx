import React from "react";
import { ICustomerTagResponse } from "../../generalSettings/customerTag/types/customerTagTypes";
import { IOrderSourceResponse } from "../../generalSettings/orderSource/types/orderSourceTypes";
import { IOrderTagResponse } from "../../generalSettings/orderTag/types/orderTagTypes";
import { ICancelReasonResponse } from "../../generalSettings/cancelReason/types/cancelReasonTypes";
import { OrderStatusSection } from "../../generalSettings/orderStatus/components/OrderStatusSection";
import { GenericSection } from "./GenericSection";
import { OrderConfirmationSettingsCard } from "../../order-confirmation/components/OrderConfirmationSettingsCard";

const OrderSettings = ({
  customerTags,
  orderSources,
  orderTags,
  cancelReasons,
}: {
  customerTags: ICustomerTagResponse;
  orderSources: IOrderSourceResponse;
  orderTags: IOrderTagResponse;
  cancelReasons: ICancelReasonResponse;
}) => {
  return (
    <div className="space-y-4">
      <OrderConfirmationSettingsCard />
      <GenericSection
        title="Customer Tags"
        data={customerTags.data}
        createItem="createCustomerTag"
        updateStatus="updateCustomerTagStatus"
        type="customerTag"
      />
      <GenericSection
        title="Order Sources"
        data={orderSources.data}
        createItem="createOrderSource"
        updateStatus="updateOrderSourceStatus"
        type="orderSource"
      />
      <GenericSection
        title="Order Tags"
        data={orderTags.data}
        createItem="createOrderTag"
        updateStatus="updateOrderTagStatus"
        type="orderTag"
      />
      <GenericSection
        title="Cancel Reasons"
        data={cancelReasons.data}
        createItem="createCancelReason"
        updateStatus="updateCancelReasonStatus"
        type="cancelReason"
      />
      <OrderStatusSection />
    </div>
  );
};

export default OrderSettings;
