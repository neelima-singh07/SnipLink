const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);
const MAX_URL_LENGTH = 2048;

export function validateUrl(input) {
  if (typeof input !== 'string') {
    return {
      isValid: false,
      error: 'originalUrl is required and must be a string.',
    };
  }

  const trimmed = input.trim();

  if (!trimmed) {
    return {
      isValid: false,
      error: 'originalUrl cannot be empty.',
    };
  }

  if (trimmed.length > MAX_URL_LENGTH) {
    return {
      isValid: false,
      error: `originalUrl must not exceed ${MAX_URL_LENGTH} characters.`,
    };
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    return {
      isValid: false,
      error: 'Please provide a valid URL including http:// or https://.',
    };
  }

  if (!ALLOWED_PROTOCOLS.has(parsedUrl.protocol)) {
    return {
      isValid: false,
      error: 'Only HTTP and HTTPS URLs are allowed.',
    };
  }

  if (!parsedUrl.hostname) {
    return {
      isValid: false,
      error: 'URL must include a valid hostname.',
    };
  }

  return {
    isValid: true,
    normalizedUrl: trimmed,
  };
}
