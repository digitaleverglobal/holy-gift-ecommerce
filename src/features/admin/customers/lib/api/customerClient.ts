// Customer Client API Functions
export interface CustomerCreateData {
  name: string;
  phone: string;
  alternative_phone?: string;
  email?: string;
  address: string;
  district: string;
  customer_tag?: string;
  notes?: string;
}

export interface CustomerUpdateData {
  name?: string;
  phone?: string;
  alternative_phone?: string;
  email?: string;
  address?: string;
  district?: string;
  customer_tag?: string | null;
  notes?: string;
  status?: "active" | "inactive" | "blocked" | "blacklisted";
}

// Create a new customer
export const createCustomer = async (data: CustomerCreateData) => {
  const response = await fetch("/api/admin/customers", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to create customer");
  }

  return response.json();
};

// Update customer
export const updateCustomer = async (
  customerId: string,
  data: CustomerUpdateData
) => {
  const response = await fetch(`/api/admin/customers/${customerId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to update customer");
  }

  return response.json();
};

// Delete customer
export const deleteCustomer = async (customerId: string) => {
  const response = await fetch(`/api/admin/customers/${customerId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to delete customer");
  }

  return response.json();
};

// Get customer by ID
export const getCustomerById = async (customerId: string) => {
  const response = await fetch(`/api/admin/customers/${customerId}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch customer");
  }

  return response.json();
};

// Get customer tags
export const getCustomerTags = async () => {
  const response = await fetch("/api/admin/customer-tags");

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch customer tags");
  }

  return response.json();
};

// Update customer tag only
export const updateCustomerTag = async (
  customerId: string,
  tagId: string | null
) => {
  return updateCustomer(customerId, { customer_tag: tagId });
};

// Update customer notes only
export const updateCustomerNotes = async (
  customerId: string,
  notes: string
) => {
  return updateCustomer(customerId, { notes });
};
