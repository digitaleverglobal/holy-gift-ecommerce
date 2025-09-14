"use server";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import React, { Suspense } from "react";
import { ITemplateSelectionResponse } from "../../theme/types/templateSelection.type";
import TemplateSettings from "../../theme/components/TemplateSettings";
import TemplateLoader from "../../theme/components/TemplateSkeleton";
import OrderSettings from "../../OrderSettings/components/OrderSettings";
import { ICustomerTagResponse } from "../../generalSettings/customerTag/types/customerTagTypes";
import { IOrderSourceResponse } from "../../generalSettings/orderSource/types/orderSourceTypes";
import { IOrderTagResponse } from "../../generalSettings/orderTag/types/orderTagTypes";
import { ICancelReasonResponse } from "../../generalSettings/cancelReason/types/cancelReasonTypes";
import OrderSettingsLoader from "../../OrderSettings/components/OrderSettingsLoader";
import { Palette, ShoppingCart } from "lucide-react";

const SettingsPage = async ({
  templateSelection,
  customerTags,
  orderSources,
  orderTags,
  cancelReasons,
}: {
  templateSelection: ITemplateSelectionResponse;
  customerTags: ICustomerTagResponse;
  orderSources: IOrderSourceResponse;
  orderTags: IOrderTagResponse;
  cancelReasons: ICancelReasonResponse;
}) => {
  return (
    <div className="container mx-auto p-6">
      <Tabs defaultValue="template">
        <TabsList className="grid w-full grid-cols-2 max-w-sm">
          <TabsTrigger className="cursor-pointer" value="template">
            <Palette /> Template Settings
          </TabsTrigger>
          <TabsTrigger className="cursor-pointer" value="order">
            <ShoppingCart /> Order Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="template" className="mt-2">
          <Suspense fallback={<TemplateLoader />}>
            <TemplateSettings
              templateSelectionResponse={Promise.resolve(templateSelection)}
            />
          </Suspense>
        </TabsContent>

        <TabsContent value="order" className="mt-2">
          <Suspense fallback={<OrderSettingsLoader />}>
            <OrderSettings
              customerTags={customerTags}
              orderSources={orderSources}
              orderTags={orderTags}
              cancelReasons={cancelReasons}
            />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SettingsPage;
