import LoginForm from "@/features/auth/components/LoginForm";
import React from "react";

// Force dynamic rendering for this page
export const dynamic = "force-dynamic";
export const revalidate = 0;

const page = () => {
  return <LoginForm />;
};

export default page;
