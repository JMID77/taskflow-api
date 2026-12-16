import { HttpErrorResponse } from '@angular/common/http';

export function describeAuthError(
  error: unknown,
  fallback: string,
  statusMessages: Readonly<Record<number, string>> = {},
): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Une erreur inattendue est survenue. Réessayez.';
  }

  if (error.status === 0) {
    return "Impossible de joindre l'API. Vérifiez qu'elle est démarrée.";
  }

  const statusMessage = statusMessages[error.status];
  if (statusMessage) {
    return statusMessage;
  }

  const body: unknown = error.error;
  if (typeof body === 'object' && body !== null && 'message' in body) {
    const message = body.message;
    if (typeof message === 'string') {
      return message;
    }
    if (Array.isArray(message) && message.every((item) => typeof item === 'string')) {
      return message.join(' ');
    }
  }

  return fallback;
}
