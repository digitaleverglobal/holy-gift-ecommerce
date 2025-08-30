// API function to create stock adjustment
export async function createStockAdjustment(data: {
  note: string;
  items: {
    product_variant_id: string;
    adjustment_type: string;
    adjustment_quantity: number;
  }[];
}) {
  try {
    const response = await fetch("/api/admin/stock-adjustment", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        errorData.error?.message || "Failed to create stock adjustment"
      );
    }

    return await response.json();
  } catch (error) {
    throw error;
  }
}

export async function deleteStockAdjustment(id: string) {
  try {
    const response = await fetch(`/api/admin/stock-adjustment/${id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        errorData.error?.message || "Failed to delete stock adjustment"
      );
    } else {
      return await response.json();
    }
  } catch (error) {
    throw error;
  }
}
