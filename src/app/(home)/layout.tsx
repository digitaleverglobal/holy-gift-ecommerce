import { Navigation } from "@/components/Shared/Navigation";
import { Footer } from "@/components/Shared/Footer";

interface HomeLayoutProps {
  children: React.ReactNode;
}

export default async function HomeLayout({
  children,
}: Readonly<HomeLayoutProps>) {
  return (
    <>
      <Navigation />
      <div className="bg-[#F6F4ED]">{children}</div>
      <Footer />
    </>
  );
}
