import { getOrCreateTemplateSelection } from "@/features/admin/theme/lib/api/templateApiServer";
import NotFound from "../not-found";
import Template1 from "@/features/client/landing/Template1";
import Template2 from "@/features/client/landing/Template2";

// Make this page dynamic since it uses cookies
export const dynamic = "force-dynamic";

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
      return (
        <div className="bg-white/85">
          <Template2 />
        </div>
      );
    default:
      console.warn(`Unknown template number: ${templateNumber}`);
      return <NotFound />;
  }
}
