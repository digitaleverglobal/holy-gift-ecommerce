import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { IVRConfigForm } from "@/features/admin/ivr/components/IVRConfigForm";
import { EchoReachConfigForm } from "@/features/admin/ivr/components/EchoReachConfigForm";
import { getIVRConfig } from "@/features/admin/ivr/lib/ivrService";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default async function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Settings", href: "/admin/settings/general" },
    { label: "IVR Configuration", href: "/admin/settings/ivr" },
  ];

  const config = await getIVRConfig();

  return (
    <StrictUserPermissionsWrapper permission={PERMISSIONS.SETTINGS.GENERAL}>
      <Breadcrumbs items={breadcrumbsItems} />

      <div className="mt-4">
        <Tabs defaultValue="legacy">
          <TabsList className="mb-6">
            <TabsTrigger value="legacy"> SYS Solution</TabsTrigger>
            <TabsTrigger value="echoreach">EchoReach SSL Wireless</TabsTrigger>
          </TabsList>

          <TabsContent value="legacy">
            <IVRConfigForm initialConfig={config} />
          </TabsContent>

          <TabsContent value="echoreach">
            <EchoReachConfigForm />
          </TabsContent>
        </Tabs>
      </div>
    </StrictUserPermissionsWrapper>
  );
}
