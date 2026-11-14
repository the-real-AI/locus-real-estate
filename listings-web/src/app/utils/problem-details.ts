import { HttpErrorResponse } from '@angular/common/http';

export interface ProblemDetails {
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string[]>;
}

export function problemErrors(err: unknown): Record<string, string[]> | null {
  if (err instanceof HttpErrorResponse && err.status === 400 && err.error?.errors) {
    return err.error.errors;
  }
  return null;
}

export function getFieldErrors(err: unknown): Record<string, string[]> {
  return problemErrors(err) || {};
}

export function getFirstFieldError(errors: Record<string, string[]>, field: string): string | null {
  const normalizedKey = Object.keys(errors).find(k => k.toLowerCase() === field.toLowerCase());
  return normalizedKey && errors[normalizedKey]?.length ? errors[normalizedKey][0] : null;
}
