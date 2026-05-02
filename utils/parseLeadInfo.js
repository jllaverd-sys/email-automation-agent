import { extractBodyText } from './emailFilters.js';

/**
 * Extracts the lead's contact info from a BoldTrail/MAXTECH notification email.
 *
 * Expected body structure (plain text or stripped HTML):
 *   "The lead below has been assigned to you."
 *   Joe Trudeau                        ← lead name (heading after phrase)
 *   CONTACT INFO
 *   (250) 863-5851 , jtrudeau1@...     ← lead email lives here
 *
 * @param {object} email - Raw Gmail Message resource (format: 'full')
 * @returns {{ name: string|null, email: string } | null}
 */
export function extractLeadContact(email) {
  const body = extractBodyText(email?.payload);
  if (!body) return null;

  const leadEmail = extractLeadEmail(body);
  if (!leadEmail) return null;

  const leadName = extractLeadName(body);
  return { name: leadName, email: leadEmail };
}

// ─── Private helpers ──────────────────────────────────────────────────────────

function extractLeadName(body) {
  // Capture everything between the assignment phrase and the "CONTACT INFO" label.
  // Works for both plain-text (newline-separated) and stripped HTML (space-separated).
  const match = body.match(
    /the lead below has been assigned to you\.?\s+([\s\S]+?)\s+CONTACT\s*INFO/i
  );
  if (!match) return null;
  // Collapse whitespace and take the first line in case of extra noise
  return match[1].replace(/\s+/g, ' ').trim().split('\n')[0].trim() || null;
}

function extractLeadEmail(body) {
  // Prefer the email inside the CONTACT INFO block (most reliable)
  const contactBlock = body.match(/CONTACT\s*INFO\s*([\s\S]{0,400}?)(?=\n[A-Z ]{4,}\n|PROPERTY|SOURCE|$)/i);
  if (contactBlock) {
    const m = contactBlock[1].match(EMAIL_RE);
    if (m) return m[0].toLowerCase();
  }
  // Fallback: first email address found anywhere in the body
  const m = body.match(EMAIL_RE);
  return m ? m[0].toLowerCase() : null;
}

const EMAIL_RE = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/;
