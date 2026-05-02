import cron from 'node-cron';
import { DateTime } from 'luxon';
import { runAgent } from './agent.js';

const TIMEZONE   = 'America/Edmonton'; // Mountain Time (auto-adjusts for DST)
const START_HOUR = 7;                  // 7:00 AM
const END_HOUR   = 22;                 // 10:00 PM (exclusive)

let isRunning = false;

function withinOperatingHours() {
  const now = DateTime.now().setZone(TIMEZONE);
  return now.hour >= START_HOUR && now.hour < END_HOUR;
}

function timestamp() {
  return DateTime.now().setZone(TIMEZONE).toFormat('yyyy-MM-dd HH:mm:ss ZZZZ');
}

async function runJob() {
  console.log(`\n[${timestamp()}] Scheduler tick`);

  if (!withinOperatingHours()) {
    console.log('Outside operating hours — skipping.');
    return;
  }

  if (isRunning) {
    console.log('Previous job still running — skipping.');
    return;
  }

  isRunning = true;
  console.log('Starting email check...\n');

  try {
    const { replied, skipped } = await runAgent();
    console.log(`\nJob complete — Replied: ${replied} | Skipped: ${skipped}`);
  } catch (err) {
    console.error('Job error:', err.message);
  } finally {
    isRunning = false;
  }
}

export function startScheduler() {
  const now = DateTime.now().setZone(TIMEZONE);

  console.log('========================================');
  console.log('  Email Automation Agent');
  console.log('========================================');
  console.log(`Timezone:        ${TIMEZONE}`);
  console.log(`Operating hours: ${START_HOUR}:00 – ${END_HOUR}:00`);
  console.log(`Current time:    ${now.toFormat('HH:mm:ss ZZZZ')}`);
  console.log(`Schedule:        Every 5 minutes`);
  console.log('========================================');

  // Run once immediately so the first check doesn't wait up to 5 minutes
  runJob();

  // Then every 5 minutes — cron expression evaluated in Mountain Time
  cron.schedule('*/5 * * * *', runJob, { timezone: TIMEZONE });
}
