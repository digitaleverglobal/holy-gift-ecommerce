"use client";

import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ImportCustomers } from "./ImportCustomers";
import { ImportProducts } from "./ImportProducts";
import { ImportOrders } from "./ImportOrders";

export function ImportPage() {
  return (
    <div className=" mx-auto ">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold ">Import Data</h1>
        <p className="text-gray-600">
          Import customers, products, and orders from Excel files
        </p>
      </div>

      <Tabs defaultValue="customers" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger className="cursor-pointer" value="customers">
            Import Customers
          </TabsTrigger>
          <TabsTrigger className="cursor-pointer " value="products">
            Import Products
          </TabsTrigger>
          <TabsTrigger className="cursor-pointer" value="orders">
            Import Orders
          </TabsTrigger>
        </TabsList>

        <TabsContent value="customers" className="space-y-6">
          <ImportCustomers />
        </TabsContent>

        <TabsContent value="products" className="space-y-6">
          <ImportProducts />
        </TabsContent>

        <TabsContent value="orders" className="space-y-6">
          <ImportOrders />
        </TabsContent>
      </Tabs>
    </div>
  );
}
