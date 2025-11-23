import { CODEmployeeActivitySection } from "./CODEmployeeActivitySection";
import { IActivity } from "@/features/admin/order-details/types/employeeActivityType";

interface CODEmployeeActivitySectionContainerProps {
  employeeActivity: IActivity[];
}

export function CODEmployeeActivitySectionContainer({
  employeeActivity,
}: CODEmployeeActivitySectionContainerProps) {
  return <CODEmployeeActivitySection activities={employeeActivity} />;
}
