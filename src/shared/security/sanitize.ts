const SENSITIVE_KEY =
  /authorization|token|secret|password|private.?key|api.?key|cookie|set-cookie|x-api-key/i;

export function sanitize(value: unknown, depth = 0): unknown {
  if (depth > 8) return '[TRUNCATED]';
  if (Array.isArray(value)) return value.map((item) => sanitize(item, depth + 1));
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        SENSITIVE_KEY.test(key) ? '[REDACTED]' : sanitize(item, depth + 1),
      ]),
    );
  }
  return typeof value === 'string'
    ? value.replace(/(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, '$1 [REDACTED]')
    : value;
}
