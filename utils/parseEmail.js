/**
 * Extracts a clean email address from a From header value.
 *
 * Handles:
 *   "John Doe <john@example.com>"  →  "john@example.com"
 *   "john@example.com"             →  "john@example.com"
 *   null / undefined / non-string  →  null
 *   malformed / no valid address   →  null
 */
export function extractEmailAddress(fromHeader) {
  if (!fromHeader || typeof fromHeader !== 'string') return null;

  // "Display Name <email>" — grab the address inside angle brackets
  const angleMatch = fromHeader.match(/<([^>]+)>/);
  if (angleMatch) {
    const address = angleMatch[1].trim().toLowerCase();
    return isValidEmail(address) ? address : null;
  }

  // Bare address — validate and return as-is
  const bare = fromHeader.trim().toLowerCase();
  return isValidEmail(bare) ? bare : null;
}

// Intentionally loose: rejects obvious non-emails without reimplementing RFC 5321.
function isValidEmail(str) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);
}
