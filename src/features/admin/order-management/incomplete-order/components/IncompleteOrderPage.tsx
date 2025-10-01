import React from "react";
import Filters from "./Filters";
import IncompleOrderTable from "./IncompleOrderTable";
import { IIncompleteOrderDoc } from "../utils/interface";

const IncompleteOrderPage = ({ data }: { data: IIncompleteOrderDoc[] }) => {
  return (
    <div>
      <Filters />
      <IncompleOrderTable data={data} />
    </div>
  );
};

export default IncompleteOrderPage;
