export type IGenericErrorMessage = {
  path: string;
  message: string;
};

export type IGenericResponse<T> = {
  meta?: {
    page: number;
    limit: number;
    total: number;
  };
  data: T;
};

export type IGenericErrorRespose = {
  status: boolean;
  message: string;
  errorMessages?: IGenericErrorMessage[];
};
