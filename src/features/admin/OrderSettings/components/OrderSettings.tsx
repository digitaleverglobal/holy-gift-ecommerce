import React from "react";
import {
  ICustomerTag,
  ICustomerTagResponse,
} from "../../generalSettings/customerTag/types/customerTagTypes";
import {
  IOrderSource,
  IOrderSourceResponse,
} from "../../generalSettings/orderSource/types/orderSourceTypes";
import {
  IOrderTag,
  IOrderTagResponse,
} from "../../generalSettings/orderTag/types/orderTagTypes";
import {
  ICancelReason,
  ICancelReasonResponse,
} from "../../generalSettings/cancelReason/types/cancelReasonTypes";
import { GenericSection } from "./GenericSection";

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
    </div>
  );
};

export default OrderSettings;
