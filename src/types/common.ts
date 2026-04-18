<<<<<<< HEAD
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
=======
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
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
