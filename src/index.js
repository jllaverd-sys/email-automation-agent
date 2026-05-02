import 'dotenv/config';
import { validateEnv } from '../utils/validateEnv.js';
import { startScheduler } from './scheduler.js';

validateEnv();
startScheduler();
