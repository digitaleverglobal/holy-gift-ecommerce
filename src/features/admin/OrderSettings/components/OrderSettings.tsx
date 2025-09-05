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
import {
  createCancelReason,
  createCustomerTag,
  createOrderSource,
  createOrderTag,
  updateCancelReasonStatus,
  updateCustomerTagStatus,
  updateOrderSourceStatus,
  updateOrderTagStatus,
} from "../lib/api/orderSettingsClient";
import { GenericSection } from "./GenericSection";

const OrderSettings = ({
  customerTagsResponse,
  orderSourcesResponse,
  orderTagsResponse,
  cancelReasonsResponse,
}: {
  customerTagsResponse: Promise<ICustomerTagResponse>;
  orderSourcesResponse: Promise<IOrderSourceResponse>;
  orderTagsResponse: Promise<IOrderTagResponse>;
  cancelReasonsResponse: Promise<ICancelReasonResponse>;
}) => {
  return (
    <div className="space-y-8">
      <GenericSection<ICustomerTag>
        title="Customer Tags"
        fetchData={customerTagsResponse}
        createItem={createCustomerTag}
        updateStatus={updateCustomerTagStatus}
        getId={(item) => (item._id !== undefined ? item._id : "")}
        getName={(item) => item.name}
        getActive={(item) => item.is_active}
      />
      <GenericSection<IOrderSource>
        title="Order Sources"
        fetchData={orderSourcesResponse}
        createItem={createOrderSource}
        updateStatus={updateOrderSourceStatus}
        getId={(item) => (item._id !== undefined ? item._id : "")}
        getName={(item) => item.name}
        getActive={(item) => item.is_active}
      />
      <GenericSection<IOrderTag>
        title="Order Tags"
        fetchData={orderTagsResponse}
        createItem={createOrderTag}
        updateStatus={updateOrderTagStatus}
        getId={(item) => (item._id !== undefined ? item._id : "")}
        getName={(item) => item.name}
        getActive={(item) => item.is_active}
      />
      <GenericSection<ICancelReason>
        title="Cancel Reasons"
        fetchData={cancelReasonsResponse}
        createItem={createCancelReason}
        updateStatus={updateCancelReasonStatus}
        getId={(item) => (item._id !== undefined ? item._id : "")}
        getName={(item) => item.name}
        getActive={(item) => item.is_active}
      />
    </div>
  );
};

export default OrderSettings;
