import {
  IOrderSelectorProps,
  IOrderStatusCount,
  OrderDetailsProps,
} from "../../orders/types";
import { IInvoiceSettings } from "@/features/admin/invoice/types/invoice.types";
import CODChangeFilterComponent from "./CODChangeFilterComponent";
import CODChangeStatusButtons from "./CODChangeStatusButtons";
import { CODChangeOrderDetailsTable } from "./CODChangeOrderDetailsTable";

const CODChangePage = ({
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
      <CODChangeFilterComponent
        employee={employee}
        allProductOptions={allProductOptions}
        allOrderTag={allOrderTag}
        allOrderSources={allOrderSources}
        data={data}
      />
      <CODChangeStatusButtons orderStatusCount={orderStatusCount} />
      <CODChangeOrderDetailsTable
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

export default CODChangePage;
