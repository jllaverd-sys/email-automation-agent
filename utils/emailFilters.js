// ─── Filter configuration ────────────────────────────────────────────────────
// Edit these arrays to change which emails the agent considers a lead.
// All comparisons are case-insensitive.

export const LEAD_SUBJECT_KEYWORDS = [
  'new lead notification',
  'new lead email',
];

export const LEAD_BODY_PHRASES = [
  'the lead below has been assigned to you',
];

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Returns true when an email is considered a lead notification.
 * Matches when ANY subject keyword OR ANY body phrase is found.
 * Checks both plain-text and HTML parts.
 *
 * @param {object} email - Raw Gmail Message resource (format: 'full')
 * @returns {boolean}
 */
export function isLeadEmail(email) {
  const subject = normalize(extractHeader(email, 'Subject'));
  const body    = normalize(extractBodyText(email?.payload));

  const subjectMatch = LEAD_SUBJECT_KEYWORDS.some((kw) =>
    subject.includes(normalize(kw))
  );
  const bodyMatch = LEAD_BODY_PHRASES.some((phrase) =>
    body.includes(normalize(phrase))
  );

  return subjectMatch || bodyMatch;
}

// ─── Body extraction (exported for reuse in parseLeadInfo.js) ─────────────────

/**
 * Returns the readable text content of a Gmail payload.
 * Tries text/plain first; falls back to stripping HTML tags.
 */
export function extractBodyText(payload) {
  const plain = extractPlainText(payload);
  if (plain.trim()) return plain;
  return stripHtml(extractHtml(payload));
}

// ─── Private helpers ──────────────────────────────────────────────────────────

function extractHeader(email, name) {
  const headers = email?.payload?.headers ?? [];
  return (
    headers.find((h) => h?.name?.toLowerCase() === name.toLowerCase())
      ?.value ?? ''
  );
}

function extractPlainText(payload) {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return Buffer.from(payload.body.data, 'base64url').toString('utf-8');
  }
  if (payload.mimeType?.startsWith('multipart/') && Array.isArray(payload.parts)) {
    for (const part of payload.parts) {
      const text = extractPlainText(part);
      if (text) return text;
    }
  }
  return '';
}

function extractHtml(payload) {
  if (!payload) return '';
  if (payload.mimeType === 'text/html' && payload.body?.data) {
    return Buffer.from(payload.body.data, 'base64url').toString('utf-8');
  }
  if (payload.mimeType?.startsWith('multipart/') && Array.isArray(payload.parts)) {
    for (const part of payload.parts) {
      const html = extractHtml(part);
      if (html) return html;
    }
  }
  return '';
}

function stripHtml(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|tr|li|h[1-6]|td)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]*/g, '\n')
    .trim();
}

function normalize(str) {
  return (str ?? '').toLowerCase().trim();
}
