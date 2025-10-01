export const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "pending":
      return "bg-yellow-100 text-yellow-800";
    case "confirmed":
      return "bg-blue-100 text-blue-800";
    case "processing":
      return "bg-purple-100 text-purple-800";
    case "in_courier":
      return "bg-orange-100 text-orange-800";
    case "delivered":
      return "bg-green-100 text-green-800";
    case "completed":
      return "bg-green-100 text-green-800";
    case "cancelled":
      return "bg-red-100 text-red-800";
    case "returned":
      return "bg-gray-100 text-gray-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

export const formatCurrency = (amount: number) => {
  return `৳${amount.toFixed(2)}`;
};

export const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const getPaymentMethodColor = (method: string) => {
  switch (method.toLowerCase()) {
    case "cash":
      return "bg-green-100 text-green-800";
    case "bkash":
      return "bg-pink-100 text-pink-800";
    case "nagad":
      return "bg-orange-100 text-orange-800";
    case "rocket":
      return "bg-purple-100 text-purple-800";
    case "bank":
      return "bg-blue-100 text-blue-800";
    case "card":
      return "bg-gray-100 text-gray-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};
