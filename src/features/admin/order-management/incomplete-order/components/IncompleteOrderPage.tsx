import React from "react";
import Filters from "./Filters";
import IncompleOrderTable from "./IncompleOrderTable";
import IncompleteOrderStats from "./IncompleteOrderStats";
import { IIncompleteOrderDoc } from "../utils/interface";
import { IOrderSelectorProps } from "../../orders/types";

const IncompleteOrderPage = ({
  data,
  page,
  total,
  employee,
  stats,
}: {
  data: IIncompleteOrderDoc[];
  total: number;
  page: number;
  employee: IOrderSelectorProps[];
  stats?: any;
}) => {
  return (
    <div>
      <Filters employee={employee} />
      <p className="italic mb-1 text-sm">
        <strong>NB:</strong> Failed order will delete automatically after 90
        days!
      </p>
      <IncompleteOrderStats data={data} serverStats={stats} />
      <IncompleOrderTable
        page={page}
        total={total}
        data={data}
        employee={employee}
      />
    </div>
  );
};

export default IncompleteOrderPage;
