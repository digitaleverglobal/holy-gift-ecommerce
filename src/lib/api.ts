import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Response interceptor for handling errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Extract the error message from the API response
    if (error.response?.data?.error?.message) {
      // Create a new error with the API message for easier access
      const apiError: any = new Error(error.response.data.error.message);
      apiError.response = error.response;
      apiError.originalError = error;
      return Promise.reject(apiError);
    }
    return Promise.reject(error);
  }
);

export default api;
