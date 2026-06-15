export function getApiErrorMessage(error: any, fallbackMessage: string): string {
  const message = error?.error?.message;

  if (Array.isArray(message) && message.length > 0 && typeof message[0] === 'string') {
    return message[0];
  }

  if (typeof message === 'string') {
    return message;
  }

  return fallbackMessage;
}