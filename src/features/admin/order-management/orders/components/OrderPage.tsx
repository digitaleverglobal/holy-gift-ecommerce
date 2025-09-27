import { IOrderSelectorProps, OrderDetailsProps } from "../types";
import FilterComponent from "./FilterComponent";
import { OrderDetailsTable } from "./OrderDetailsTable";
import OrderStatusButtons from "./OrderStatusButtons";

const OrderPage = ({
  data,
  total,
  page,
  employee,
  allProductOptions,
  allOrderTag,
}: {
  data: OrderDetailsProps[];
  total: number;
  page: number;
  employee: IOrderSelectorProps[];
  allProductOptions: IOrderSelectorProps[];
  allOrderTag: IOrderSelectorProps[];
}) => {
  return (
    <div>
      <FilterComponent
        employee={employee}
        allProductOptions={allProductOptions}
        allOrderTag={allOrderTag}
      />
      <OrderStatusButtons />
      <OrderDetailsTable
        data={data}
        employee={employee}
        total={total}
        page={page}
      />
    </div>
  );
};

export default OrderPage;
