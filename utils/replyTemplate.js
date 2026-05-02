/**
 * Builds the subject and body for a lead reply.
 *
 * @param {string}      originalSubject - Subject of the incoming notification email
 * @param {string|null} leadName        - Lead's first/full name extracted from the email body
 * @returns {{ subject: string, body: string }}
 */
export function buildLeadReply(originalSubject, leadName) {
  const agentName = process.env.AGENT_NAME;
  const greeting  = leadName ? `Hey ${leadName},` : 'Hey,';

  const subject = `Re: ${originalSubject}`;

  const body = `${greeting}

Thanks for reaching out. My name is ${agentName}, and I'm the realtor for this listing.

Let me know if you have any questions — happy to chat.

Best,
${agentName}`;

  return { subject, body };
}
