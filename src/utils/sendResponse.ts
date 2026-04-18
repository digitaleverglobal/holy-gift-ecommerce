<<<<<<< HEAD
import { IGenericErrorMessage } from "@/types/common";

type ApiResponse<T> = {
  status: boolean;
  message: string;
  data?: T;
  meta?: {
    total?: number;
    limit?: number;
    page?: number;
  };
  errorMessages?: IGenericErrorMessage[];
};

export const sendResponse = <T>(
  status: boolean,
  message: string,
  data?: T,
  meta?: {
    total?: number;
    limit?: number;
    page?: number;
  },
  errorMessages?: IGenericErrorMessage[],
): ApiResponse<T> => {
  return {
    status,
    message,
    ...(data !== undefined && { data }),
    ...(errorMessages !== undefined && { errorMessages }),
    meta,
  };
};
=======
import { IGenericErrorMessage } from "@/types/common";

type ApiResponse<T> = {
  status: boolean;
  message: string;
  data?: T;
  meta?: {
    total?: number;
    limit?: number;
    page?: number;
  };
  errorMessages?: IGenericErrorMessage[];
};

export const sendResponse = <T>(
  status: boolean,
  message: string,
  data?: T,
  meta?: {
    total?: number;
    limit?: number;
    page?: number;
  },
  errorMessages?: IGenericErrorMessage[],
): ApiResponse<T> => {
  return {
    status,
    message,
    ...(data !== undefined && { data }),
    ...(errorMessages !== undefined && { errorMessages }),
    meta,
  };
};
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
