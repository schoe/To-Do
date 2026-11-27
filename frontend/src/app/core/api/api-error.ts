import { HttpErrorResponse } from '@angular/common/http';

/** Mirrors the backend's single error shape (ApiErrorResponse). */
export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  fieldErrors: ApiFieldError[];
}

function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ApiErrorResponse).message === 'string' &&
    typeof (value as ApiErrorResponse).status === 'number'
  );
}

/** A user-facing message for any HTTP error. */
export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Cannot reach the server. Check your connection and try again.';
    }
    if (isApiErrorResponse(error.error)) {
      return error.error.message;
    }
    return `Request failed (${error.status}).`;
  }
  return 'Something went wrong.';
}

/** Field errors from a 400 response, keyed by field name (e.g. "title", "subtasks[0].title"). */
export function fieldErrors(error: unknown): Record<string, string> {
  if (error instanceof HttpErrorResponse && isApiErrorResponse(error.error)) {
    return Object.fromEntries((error.error.fieldErrors ?? []).map((e) => [e.field, e.message]));
  }
  return {};
}
