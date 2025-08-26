"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, Trash2, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { mockProductsWithStock } from "../mock-data/mockStockData";

const stockAdjustmentSchema = z.object({
  note: z.string().min(1, "Note is required"),
  products: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        variation: z.string(),
        sku: z.string(),
        available: z.number(),
        adjustmentQuantity: z
          .number()
          .min(1, "Adjustment quantity must be at least 1"),
        adjustmentType: z.enum(["addition", "subtraction"]),
        note: z.string().optional(),
      })
    )
    .min(1, "At least one product is required"),
});

type StockAdjustmentForm = z.infer<typeof stockAdjustmentSchema>;

interface SelectedProduct {
  id: string;
  name: string;
  variation: string;
  sku: string;
  available: number;
  adjustmentQuantity: number;
  adjustmentType: "addition" | "subtraction";
  note: string;
}

export default function CreateStockAdjustmentPage() {
  const router = useRouter();
  const [selectedProducts, setSelectedProducts] = React.useState<
    SelectedProduct[]
  >([]);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");

  const form = useForm<StockAdjustmentForm>({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: {
      note: "",
      products: [],
    },
  });

  const filteredProducts = mockProductsWithStock.filter(
    (product) =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addProduct = (product: (typeof mockProductsWithStock)[0]) => {
    const isAlreadyAdded = selectedProducts.some((p) => p.id === product.id);
    if (isAlreadyAdded) return;

    const newProduct: SelectedProduct = {
      id: product.id,
      name: product.name,
      variation: product.variation,
      sku: product.sku,
      available: product.available,
      adjustmentQuantity: 1,
      adjustmentType: "addition",
      note: "",
    };

    setSelectedProducts((prev) => [...prev, newProduct]);
    setSearchOpen(false);
    setSearchQuery("");
  };

  const removeProduct = (productId: string) => {
    setSelectedProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const updateProduct = (
    productId: string,
    field: keyof SelectedProduct,
    value: any
  ) => {
    setSelectedProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, [field]: value } : p))
    );
  };

  const onSubmit = (data: StockAdjustmentForm) => {
    const formData = {
      ...data,
      products: selectedProducts,
      date: new Date().toISOString().split("T")[0],
      addedBy: "Current User", // This would come from auth context
      items: selectedProducts.length,
    };

    console.log("[v0] Stock Adjustment Form Data:", formData);

    // Here you would typically send the data to your API
    // For now, we'll just show success and redirect
    alert("Stock adjustment created successfully!");
    router.push("/stock-adjustments");
  };

  // Update form products when selectedProducts changes
  React.useEffect(() => {
    form.setValue("products", selectedProducts);
  }, [selectedProducts, form]);

  return (
    <div className="container mx-auto ">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Create Adjustment
            </h1>
          </div>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Product Search */}
          <Card className="border-purple-200 shadow-sm">
            <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50">
              <CardTitle className="text-lg text-purple-800">
                Select Product*
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
                <DialogTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start text-left font-normal border-purple-200 hover:bg-purple-50 bg-transparent"
                  >
                    <Search className="mr-2 h-4 w-4 text-purple-500" />
                    Search Product
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Select Product</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      placeholder="Search products..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="border-purple-200 focus:border-purple-400"
                    />
                    <div className="max-h-96 overflow-y-auto space-y-2">
                      {filteredProducts.map((product) => (
                        <div
                          key={product.id}
                          className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                          onClick={() => addProduct(product)}
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={product.image || "/placeholder.svg"}
                              alt={product.name}
                              className="w-10 h-10 rounded-md object-cover"
                            />
                            <div>
                              <p className="font-medium">{product.name}</p>
                              <p className="text-sm text-gray-500">
                                {product.variation} • {product.sku} • Available:{" "}
                                {product.available}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>

          {/* Listed Products */}
          <Card className="border-purple-200 shadow-sm">
            <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50">
              <CardTitle className="text-lg text-purple-800">
                Listed Product
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead className="font-semibold text-gray-700">
                        Name
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700">
                        Variation
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700">
                        SKU
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700">
                        Available
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700">
                        Adjustment Quantity
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700">
                        Adjustment Type
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700">
                        Note
                      </TableHead>
                      <TableHead className="font-semibold text-gray-700 w-16"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedProducts.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="h-24 text-center text-gray-500"
                        >
                          No products added yet
                        </TableCell>
                      </TableRow>
                    ) : (
                      selectedProducts.map((product) => (
                        <TableRow key={product.id} className="hover:bg-gray-50">
                          <TableCell>
                            <div className="font-medium">{product.name}</div>
                          </TableCell>
                          <TableCell>{product.variation}</TableCell>
                          <TableCell>{product.sku}</TableCell>
                          <TableCell>
                            <span
                              className={`font-medium ${
                                product.available < 0
                                  ? "text-red-600"
                                  : "text-green-600"
                              }`}
                            >
                              {product.available}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="1"
                              value={product.adjustmentQuantity}
                              onChange={(e) =>
                                updateProduct(
                                  product.id,
                                  "adjustmentQuantity",
                                  Number.parseInt(e.target.value) || 1
                                )
                              }
                              className="w-20 border-purple-200 focus:border-purple-400"
                            />
                          </TableCell>
                          <TableCell>
                            <Select
                              value={product.adjustmentType}
                              onValueChange={(
                                value: "addition" | "subtraction"
                              ) =>
                                updateProduct(
                                  product.id,
                                  "adjustmentType",
                                  value
                                )
                              }
                            >
                              <SelectTrigger className="w-32 border-purple-200 focus:border-purple-400">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="addition">
                                  Addition
                                </SelectItem>
                                <SelectItem value="subtraction">
                                  Subtraction
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <Input
                              placeholder="Note"
                              value={product.note}
                              onChange={(e) =>
                                updateProduct(
                                  product.id,
                                  "note",
                                  e.target.value
                                )
                              }
                              className="w-32 border-purple-200 focus:border-purple-400"
                            />
                          </TableCell>
                          <TableCell>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeProduct(product.id)}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Note */}
          <Card className="border-purple-200 shadow-sm">
            <CardContent className="pt-6">
              <FormField
                control={form.control}
                name="note"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-purple-800 font-medium">
                      Note
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter adjustment note..."
                        className="border-purple-200 focus:border-purple-400 min-h-[100px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex justify-start">
            <Button
              type="submit"
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-2 shadow-lg"
            >
              Submit
            </Button>
          </div>

          <p className="text-sm text-gray-600">
            <span className="text-red-500">NB:</span> * marked are required
            field.
          </p>
        </form>
      </Form>
    </div>
  );
}
