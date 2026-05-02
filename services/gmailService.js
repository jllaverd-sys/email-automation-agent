import { google } from 'googleapis';
import { getAuthenticatedClient } from './auth.js';

export const PROCESSED_LABEL = 'processed';

let _gmail = null;

async function client() {
  if (_gmail) return _gmail;
  const auth = await getAuthenticatedClient();
  _gmail = google.gmail({ version: 'v1', auth });
  return _gmail;
}

/**
 * Returns up to `maxResults` unread messages with their full payload.
 * Each object is the raw Gmail Message resource:
 * https://developers.google.com/gmail/api/reference/rest/v1/users.messages#Message
 */
export async function getUnreadEmails(maxResults = 10) {
  const gmail = await client();

  const listRes = await gmail.users.messages.list({
    userId: 'me',
    q: 'is:unread',
    maxResults,
  });

  const stubs = listRes.data.messages ?? [];
  if (stubs.length === 0) return [];

  return Promise.all(
    stubs.map(({ id }) =>
      gmail.users.messages
        .get({ userId: 'me', id, format: 'full' })
        .then((r) => r.data)
    )
  );
}

/**
 * Sends an email from the authenticated account.
 * @param {string} to      - Recipient address, e.g. "user@example.com"
 * @param {string} subject - Email subject line
 * @param {string} body    - Plain-text message body
 */
export async function sendReply(to, subject, body) {
  const gmail = await client();
  const raw = buildRawMessage(to, subject, body);
  await gmail.users.messages.send({
    userId: 'me',
    requestBody: { raw },
  });
}

/**
 * Removes the UNREAD label from a message.
 * @param {string} messageId - The Gmail message ID (from getUnreadEmails)
 */
export async function markAsRead(messageId) {
  const gmail = await client();
  await gmail.users.messages.modify({
    userId: 'me',
    id: messageId,
    requestBody: { removeLabelIds: ['UNREAD'] },
  });
}

/**
 * Returns the ID of the named Gmail label, creating it if it doesn't exist.
 * @param {string} name - Label name (e.g. "processed")
 * @returns {Promise<string>} Label ID
 */
export async function getOrCreateLabel(name) {
  const gmail = await client();
  const res = await gmail.users.labels.list({ userId: 'me' });
  const existing = res.data.labels?.find((l) => l.name === name);
  if (existing) return existing.id;

  const created = await gmail.users.labels.create({
    userId: 'me',
    requestBody: { name },
  });
  return created.data.id;
}

/**
 * Applies a label to a message and removes the UNREAD label in one call.
 * @param {string} messageId - Gmail message ID
 * @param {string} labelId   - Label ID returned by getOrCreateLabel
 */
export async function applyLabel(messageId, labelId) {
  const gmail = await client();
  await gmail.users.messages.modify({
    userId: 'me',
    id: messageId,
    requestBody: {
      addLabelIds: [labelId],
      removeLabelIds: ['UNREAD'],
    },
  });
}

// Encodes a plain-text email into the base64url RFC 2822 format Gmail expects.
function buildRawMessage(to, subject, body) {
  const lines = [
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    '',
    body,
  ];
  return Buffer.from(lines.join('\r\n')).toString('base64url');
}
