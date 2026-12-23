/**
 * Security utilities following Privacy by Design principles:
 * - API key masking in logs/exports
 * - HTML/XSS sanitization
 * - Prompt injection defense for subtitle text
 */

export function maskApiKey(key: string | undefined): string {
  if (!key || key.length < 8) return '***';
  return `${key.slice(0, 4)}...${key.slice(-4)}`;
}

export function sanitizeText(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Wraps untrusted subtitle text as data to prevent prompt injection.
 * Strips control characters and delimiters that could break prompt boundaries.
 */
export function wrapSubtitleAsData(text: string): string {
  const cleaned = text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<\/?subtitle_data>/gi, '');
  return `<subtitle_data>${cleaned}</subtitle_data>`;
}

export function isValidHttpsOrLocalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
