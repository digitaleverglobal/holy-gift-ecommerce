import React from "react";
import { OrderDetailsProps } from "../types";
import PrintOrders from "./PrintOrders";
import OrderSource from "./OrderSource";
import EmployeeOrders from "./EmployeeOrders";
import OrderByLocation from "./OrderByLocation";
import CourierStatuses from "./CourierStatuses";
import OrderPreviousStatus from "./OrderPreviousStatus";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const UtilButtons = ({}: { data: OrderDetailsProps[] }) => {
  return (
    <div className="mt-5 flex items-center gap-2.5">
      <StrictUserPermissionsWrapper
        permission={PERMISSIONS.ORDER.PRINT_SELECTED}
      >
        <PrintOrders />
      </StrictUserPermissionsWrapper>
      <OrderSource />
      <EmployeeOrders />
      <OrderByLocation />
      <CourierStatuses />
      <OrderPreviousStatus />
    </div>
  );
};

export default UtilButtons;
