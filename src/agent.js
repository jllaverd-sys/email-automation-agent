import {
  getUnreadEmails,
  sendReply,
  getOrCreateLabel,
  applyLabel,
  PROCESSED_LABEL,
} from '../services/gmailService.js';
import { isLeadEmail } from '../utils/emailFilters.js';
import { extractLeadContact } from '../utils/parseLeadInfo.js';
import { buildLeadReply } from '../utils/replyTemplate.js';

/**
 * Runs the full lead-processing workflow.
 * Safe to call multiple times — already-processed emails are skipped via label check.
 *
 * @returns {Promise<{ replied: number, skipped: number }>}
 */
export async function runAgent() {
  const processedLabelId = await getOrCreateLabel(PROCESSED_LABEL);

  const emails = await getUnreadEmails(10);
  console.log(`Fetched ${emails.length} unread email(s).`);

  const stats = { replied: 0, skipped: 0 };

  for (const email of emails) {
    const fromHeader    = email.payload?.headers?.find((h) => h.name === 'From');
    const subjectHeader = email.payload?.headers?.find((h) => h.name === 'Subject');
    const from          = fromHeader?.value ?? '(unknown sender)';
    const subject       = subjectHeader?.value ?? '(no subject)';

    console.log(`\n[${email.id}]`);
    console.log(`  From:    ${from}`);
    console.log(`  Subject: ${subject}`);

    if (!isLeadEmail(email)) {
      console.log(`  Result:  Not a lead — skipping.`);
      stats.skipped++;
      continue;
    }

    if (email.labelIds?.includes(processedLabelId)) {
      console.log(`  Result:  Already processed — skipping.`);
      stats.skipped++;
      continue;
    }

    const leadContact = extractLeadContact(email);
    if (!leadContact) {
      console.warn(`  Result:  Could not extract lead contact info from body — skipping.`);
      stats.skipped++;
      continue;
    }

    console.log(`  Lead detected.`);
    console.log(`  Name:    ${leadContact.name ?? '(unknown)'}`);
    console.log(`  Email:   ${leadContact.email}`);

    const { subject: replySubject, body } = buildLeadReply(subject, leadContact.name);

    console.log(`  Sending reply...`);
    await sendReply(leadContact.email, replySubject, body);

    console.log(`  Applying label "${PROCESSED_LABEL}"...`);
    await applyLabel(email.id, processedLabelId);

    console.log(`  Result:  Done.`);
    stats.replied++;
  }

  return stats;
}
