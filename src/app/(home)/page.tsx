import { getOrCreateTemplateSelection } from "@/features/admin/theme/lib/api/templateApiServer";
import Template1 from "@/features/landing/components/Template1";
import NotFound from "../not-found";
import Template2 from "@/features/landing/components/Template2";

export default async function LandingPage() {
  const { data } = await getOrCreateTemplateSelection();

  const renderTemplate = () => {
    switch (data.template_number) {
      case 1:
        return <Template1 />;
      case 2:
        return <Template2 />;
      default:
        return <NotFound />;
    }
  };

  return <div>{renderTemplate()}</div>;
}
