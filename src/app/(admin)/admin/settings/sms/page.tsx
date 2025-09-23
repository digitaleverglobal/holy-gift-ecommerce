import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { AccessWrapperNew } from "@/features/admin/permission/components/AccessWrapperNew";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import SMSConfigForm from "@/features/admin/sms/components/SMSConfigForm";
import SMSPage from "@/features/admin/sms/components/SMSPage";
import { getSMSConfig } from "@/features/admin/sms/lib/api/smsConfigServer";
import { getSmsTemplates } from "@/features/admin/sms/lib/api/smsTemplateServer";
import { getServerAuthSession } from "@/lib/authOptions";

export default async function Page() {
  const breadcrumbsItems = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Settings", href: "/admin/settings" },
    { label: "SMS Config", href: "/admin/settings/sms" },
  ];

  const session = await getServerAuthSession();
  if (!session?.user) {
    return <div className="p-4">Unauthorized</div>;
  }
  const smsConfig = await getSMSConfig();
  const smsTemplates = await getSmsTemplates();
  console.log("smsTemplates", smsTemplates);

  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <AccessWrapperNew permissionCode={PERMISSIONS.SETTINGS.SMS}>
        <SMSPage
          initialConfig={smsConfig.data}
          smsTemplates={smsTemplates ?? []}
        />
      </AccessWrapperNew>
    </>
  );
}
