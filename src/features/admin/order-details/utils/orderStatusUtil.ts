export const getStatusColor = (status: string) => {
  const statusLower = status.toLowerCase();

  if (statusLower.includes("pending")) {
    return "text-yellow-600 bg-yellow-50 border-yellow-200";
  }
  if (statusLower.includes("confirmed")) {
    return "text-blue-600 bg-blue-50 border-blue-200";
  }
  if (statusLower.includes("processing")) {
    return "text-purple-600 bg-purple-50 border-purple-200";
  }
  if (statusLower.includes("courier") || statusLower.includes("shipped")) {
    return "text-orange-600 bg-orange-50 border-orange-200";
  }
  if (statusLower.includes("delivered") || statusLower.includes("completed")) {
    return "text-green-600 bg-green-50 border-green-200";
  }
  if (statusLower.includes("cancelled") || statusLower.includes("returned")) {
    return "text-red-600 bg-red-50 border-red-200";
  }

  return "text-gray-600 bg-gray-50 border-gray-200";
};

export const getStatusBadgeColor = (status: string) => {
  const statusLower = status.toLowerCase();

  if (statusLower.includes("pending")) {
    return "bg-yellow-100 text-yellow-800";
  }
  if (statusLower.includes("confirmed")) {
    return "bg-blue-100 text-blue-800";
  }
  if (statusLower.includes("processing")) {
    return "bg-purple-100 text-purple-800";
  }
  if (statusLower.includes("courier") || statusLower.includes("shipped")) {
    return "bg-orange-100 text-orange-800";
  }
  if (statusLower.includes("delivered") || statusLower.includes("completed")) {
    return "bg-green-100 text-green-800";
  }
  if (statusLower.includes("cancelled") || statusLower.includes("returned")) {
    return "bg-red-100 text-red-800";
  }

  return "bg-gray-100 text-gray-800";
};
