import { HttpErrorResponse } from '@angular/common/http';
import { errorMessage, type ApiErrorBody } from '../api';

/** Errors of a failed form request: one message per field, plus a general message for the form. */
export interface FormErrors {
  fields: Record<string, string>;
  /** The error code of the backend (e.g. NICKNAME_TAKEN), when there is one. */
  code: string | null;
  message: string;
}

/**
 * Turns a backend error into form errors. A 400 VALIDATION_ERROR carries
 * `details.fields = { "body.nickname": "..." }`: the "body." prefix is removed, so the keys are the form
 * control names. Any other error gives only the general message.
 */
export function fieldErrors(err: unknown): FormErrors {
  if (!(err instanceof HttpErrorResponse)) {
    return { fields: {}, code: null, message: 'Something went wrong. Try again.' };
  }
  const body = err.error as Partial<ApiErrorBody> | null;
  const details = body?.error?.details as { fields?: Record<string, string> } | undefined;
  const fields: Record<string, string> = {};
  for (const [path, text] of Object.entries(details?.fields ?? {})) {
    fields[path.replace(/^(body|query|params)\./, '')] = text;
  }
  return { fields, code: body?.error?.code ?? null, message: errorMessage(err) };
}

/**
 * Only paths inside this app are accepted as returnUrl after login ("/profile", not "https://evil.test" or
 * "//evil.test"): otherwise a crafted link could send the user to another site after they log in.
 */
export function safeReturnUrl(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
  if (value.startsWith('/auth')) return '/';
  return value;
}
