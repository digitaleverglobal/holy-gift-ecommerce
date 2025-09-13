import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import SMSConfigForm from "@/features/admin/sms/components/SMSConfigForm";
import { getSMSConfig } from "@/features/admin/sms/lib/api/smsConfigServer";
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
  console.log(smsConfig);

  return (
    <>
      <Breadcrumbs items={breadcrumbsItems} />
      <SMSConfigForm initialConfig={smsConfig.data} />
    </>
  );
}
