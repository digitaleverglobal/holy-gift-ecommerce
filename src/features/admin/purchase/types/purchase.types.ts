export type Product = {
  id: string;
  name: string;
  image: string;
  sku: string;
  category: string;
  variants?: Array<{
    id: string;
    sku: string;
    attributes: Array<{
      name: string;
      value: string;
    }>;
  }>;
};
