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

const UtilButtons = ({
  data,
  queryString,
}: {
  data: OrderDetailsProps[];
  queryString?: any;
}) => {
  console.log("UtilButtons render with data:", data);
  return (
    <div className="mt-5 flex items-center gap-2.5">
      <PrintOrders />
      <OrderSource data={data} queryString={queryString} />
      <EmployeeOrders queryString={queryString} />
      <OrderByLocation queryString={queryString} />
      <CourierStatuses queryString={queryString} />
      <OrderPreviousStatus queryString={queryString} />
    </div>
  );
};

export default UtilButtons;
