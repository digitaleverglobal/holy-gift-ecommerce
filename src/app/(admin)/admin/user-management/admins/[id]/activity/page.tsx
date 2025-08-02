"use client";
import EmployeesActivityPage from "@/features/admin/employees/components/EmployeeActivityPage";
import { useParams } from "next/navigation";
import React from "react";

const page = () => {
  const params = useParams();
  const adminId = params.id as string;
  return <EmployeesActivityPage adminId={adminId} />;
};

export default page;
