export type ApiError = {
  ok: false;
  error: {
    code: string;
    message: string;
  };
};

export type ApiSuccess<T> = {
  ok: true;
  data: T;
};

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export function apiOk<T>(data: T): ApiSuccess<T> {
  return { ok: true, data };
}

export function apiError(code: string, message: string): ApiError {
  return { ok: false, error: { code, message } };
}
