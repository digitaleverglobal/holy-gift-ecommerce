import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL || "http://localhost:3000/api/admin",
  headers: {
    "Content-Type": "application/json",
  },
});

// Response interceptor for handling errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Extract the error message from the API response
    if (error.response?.data?.error) {
      const errorData = error.response.data.error;
      let errorMessage = errorData.message || "An error occurred";

      // If there are validation details, extract and format them
      if (
        errorData.details &&
        Array.isArray(errorData.details) &&
        errorData.details.length > 0
      ) {
        // Get the first validation error message
        const firstDetail = errorData.details[0];
        errorMessage = firstDetail.message || errorMessage;

        // If there are multiple errors, you could combine them
        // errorMessage = errorData.details.map((detail: any) => detail.message).join(', ');
      }

      // Create a new error with the formatted message for easier access
      const apiError: any = new Error(errorMessage);
      apiError.response = error.response;
      apiError.originalError = error;
      apiError.details = errorData.details; // Keep details for further processing if needed
      return Promise.reject(apiError);
    }
    return Promise.reject(error);
  }
);

export default api;
