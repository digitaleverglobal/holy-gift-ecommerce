import TopLoader from "@/components/TopLoader/top-loader";
import { Suspense } from "react";

const Loading = () => {
  return (
    <Suspense fallback={null}>
      <TopLoader />
    </Suspense>
  );
};

export default Loading;
