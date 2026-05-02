/**
 * One-shot entry point used by GitHub Actions.
 * Checks operating hours, runs the agent once, then exits.
 */
import 'dotenv/config';
import { DateTime } from 'luxon';
import { validateEnv } from '../utils/validateEnv.js';
import { runAgent } from './agent.js';

const TIMEZONE   = 'America/Edmonton';
const START_HOUR = 7;
const END_HOUR   = 22;

validateEnv();

const now = DateTime.now().setZone(TIMEZONE);
console.log(`Current time: ${now.toFormat('HH:mm:ss ZZZZ')}`);

if (now.hour < START_HOUR || now.hour >= END_HOUR) {
  console.log('Outside operating hours — skipping.');
  process.exit(0);
}

const stats = await runAgent();
console.log(`\nDone — Replied: ${stats.replied} | Skipped: ${stats.skipped}`);
