import { getOrCreateTemplateSelection } from "@/features/admin/theme/lib/api/templateApiServer";
import NotFound from "../not-found";

import Template1 from "@/features/client/landing/components/Template1";
import Template2 from "@/features/client/landing/components/Template2";

export default async function LandingPage() {
  try {
    const { data } = await getOrCreateTemplateSelection();

    if (!data?.template_number) {
      return <NotFound />;
    }

    return renderTemplateByNumber(data.template_number);
  } catch (error) {
    console.error("Error loading template selection:", error);
    return <NotFound />;
  }
}

function renderTemplateByNumber(templateNumber: number) {
  switch (templateNumber) {
    case 1:
      return <Template1 />;
    case 2:
      return <Template2 />;
    default:
      console.warn(`Unknown template number: ${templateNumber}`);
      return <NotFound />;
  }
}
