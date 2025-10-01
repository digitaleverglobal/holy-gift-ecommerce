import { EmployeeActivitySection } from "./EmployeeActivitySection";
import { IActivity } from "../types/employeeActivityType";

interface EmployeeActivitySectionContainerProps {
  employeeActivity: IActivity[];
}

export function EmployeeActivitySectionContainer({
  employeeActivity,
}: EmployeeActivitySectionContainerProps) {
  return <EmployeeActivitySection activities={employeeActivity} />;
}
