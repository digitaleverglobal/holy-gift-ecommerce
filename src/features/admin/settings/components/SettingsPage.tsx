import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import React, { Suspense } from "react";
import { ITemplateSelectionResponse } from "../../theme/types/templateSelection.type";
import TemplateSettings from "../../theme/components/TemplateSettings";
import TemplateLoader from "../../theme/components/TemplateSkeleton";

const SettingsPage = async ({
  templateSelectionResponse,
}: {
  templateSelectionResponse: Promise<ITemplateSelectionResponse>;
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
          <div className="space-y-6">
            {/* <h2 className="text-2xl font-bold">Order Settings</h2> */}
            <div className="p-6 bg-white rounded-lg shadow-sm">
              {/* Placeholder for Order Settings content */}
              <p className="text-gray-600">
                Order settings configuration will be implemented here. This
                section can include options for order processing, payment
                methods, shipping settings, etc.
              </p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SettingsPage;
