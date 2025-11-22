import { EmployeeActivitySection } from "@/features/admin/order-details/components/EmployeeActivitySection";
import { IActivity } from "@/features/admin/order-details/types/employeeActivityType";

interface CODEmployeeActivitySectionContainerProps {
  employeeActivity: IActivity[];
}

export function CODEmployeeActivitySectionContainer({
  employeeActivity,
}: CODEmployeeActivitySectionContainerProps) {
  return <EmployeeActivitySection activities={employeeActivity} />;
}
