import {
  IOrderSelectorProps,
  IOrderStatusCount,
  OrderDetailsProps,
} from "../types";
import { IInvoiceSettings } from "@/features/admin/invoice/types/invoice.types";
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
  allOrderSources,
  orderStatusCount,
  invoiceSettings,
  siteConfig,
}: {
  data: OrderDetailsProps[];
  total: number;
  page: number;
  employee: IOrderSelectorProps[];
  allProductOptions: IOrderSelectorProps[];
  allOrderTag: IOrderSelectorProps[];
  allOrderSources: IOrderSelectorProps[];
  orderStatusCount: IOrderStatusCount[];
  invoiceSettings?: IInvoiceSettings;
  siteConfig?: any;
}) => {
  return (
    <div>
      <FilterComponent
        employee={employee}
        allProductOptions={allProductOptions}
        allOrderTag={allOrderTag}
        allOrderSources={allOrderSources}
        data={data}
      />
      <OrderStatusButtons orderStatusCount={orderStatusCount} />
      <OrderDetailsTable
        data={data}
        employee={employee}
        total={total}
        page={page}
        invoiceSettings={invoiceSettings}
        siteConfig={siteConfig}
      />
    </div>
  );
};

export default OrderPage;
