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

const SettingsPage = async ({
  templateSelectionResponse,
  customerTagsResponse,
  orderSourcesResponse,
  orderTagsResponse,
  cancelReasonsResponse,
}: {
  templateSelectionResponse: Promise<ITemplateSelectionResponse>;
  customerTagsResponse: Promise<ICustomerTagResponse>;
  orderSourcesResponse: Promise<IOrderSourceResponse>;
  orderTagsResponse: Promise<IOrderTagResponse>;
  cancelReasonsResponse: Promise<ICancelReasonResponse>;
}) => {
  return (
    <div className="container mx-auto p-6">
      <Tabs defaultValue="template">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger className="cursor-pointer" value="template">
            Template Settings
          </TabsTrigger>
          <TabsTrigger className="cursor-pointer" value="order">
            Order Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="template" className="mt-2">
          <Suspense fallback={<TemplateLoader />}>
            <TemplateSettings
              templateSelectionResponse={templateSelectionResponse}
            />
          </Suspense>
        </TabsContent>

        <TabsContent value="order" className="mt-2">
          <OrderSettings
            customerTagsResponse={customerTagsResponse}
            orderSourcesResponse={orderSourcesResponse}
            orderTagsResponse={orderTagsResponse}
            cancelReasonsResponse={cancelReasonsResponse}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SettingsPage;
