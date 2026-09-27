const SENSITIVE_PATTERN =
  /token|secret|password|passwd|api[-_]?key|authorization|cookie|otp|pin|credential/i;

export const REDACTED = '[REDACTED]';

const MAX_DEPTH = 6;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function redactBody(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH || !isPlainObject(value)) {
    return Array.isArray(value)
      ? value.map((entry) => redactBody(entry, depth + 1))
      : value;
  }

  const out: Record<string, unknown> = {};

  for (const [key, entry] of Object.entries(value)) {
    out[key] = SENSITIVE_PATTERN.test(key)
      ? REDACTED
      : redactBody(entry, depth + 1);
  }

  return out;
}

export function isBodyLogEnabled(): boolean {
  return process.env.HTTP_BODY_LOG === 'true';
}

const MAX_BODY_CHARS = 4000;

export function formatBody(value: unknown): string {
  let text: string;

  try {
    text = JSON.stringify(value) ?? '[empty]';
  } catch {
    return '[unloggable body]';
  }

  return text.length > MAX_BODY_CHARS
    ? `${text.slice(0, MAX_BODY_CHARS)}…[truncated]`
    : text;
}

export function isLoggableContentType(
  contentType: string | undefined,
): boolean {
  if (!contentType) {
    return true;
  }
  return !/multipart|octet-stream|image\/|video\/|pdf/i.test(contentType);
}
