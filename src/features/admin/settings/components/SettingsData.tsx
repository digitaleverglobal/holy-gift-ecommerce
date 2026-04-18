import { cache } from "react";
import "server-only";
import {
  getCustomerTags,
  getOrderSources,
  getOrderTags,
  getCancelReasons,
} from "@/features/admin/OrderSettings/lib/api/orderSettingsServer";
import { ITemplateSelectionResponse } from "@/features/admin/theme/types/templateSelection.type";
import { ICustomerTagResponse } from "@/features/admin/generalSettings/customerTag/types/customerTagTypes";
import { IOrderSourceResponse } from "@/features/admin/generalSettings/orderSource/types/orderSourceTypes";
import { IOrderTagResponse } from "@/features/admin/generalSettings/orderTag/types/orderTagTypes";
import { ICancelReasonResponse } from "@/features/admin/generalSettings/cancelReason/types/cancelReasonTypes";
import { getOrCreateTemplateSelection } from "../../theme/lib/api/templateApiServer";

export const preloadSettingsData = () => {
  void getCachedTemplateSelection();
  void getCachedCustomerTags();
  void getCachedOrderSources();
  void getCachedOrderTags();
  void getCachedCancelReasons();
};

export const getCachedTemplateSelection = cache(
  async (): Promise<ITemplateSelectionResponse> => {
    return await getOrCreateTemplateSelection();
  }
);

export const getCachedCustomerTags = cache(
  async (): Promise<ICustomerTagResponse> => {
    return await getCustomerTags();
  }
);

export const getCachedOrderSources = cache(
  async (): Promise<IOrderSourceResponse> => {
    return await getOrderSources();
  }
);

export const getCachedOrderTags = cache(
  async (): Promise<IOrderTagResponse> => {
    return await getOrderTags();
  }
);

export const getCachedCancelReasons = cache(
  async (): Promise<ICancelReasonResponse> => {
    return await getCancelReasons();
  }
);
