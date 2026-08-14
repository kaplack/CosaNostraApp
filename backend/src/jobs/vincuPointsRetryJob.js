import { env } from '../config/env.js';
import { retryDuePointsOperations } from '../services/vincuPointsSyncService.js';

let timer = null;
let running = false;

async function run() {
  if (running) return;
  running = true;
  try {
    await retryDuePointsOperations();
  } catch (err) {
    console.error('Vincu points retry job failed', { message: err.message });
  } finally {
    running = false;
  }
}

export function startVincuPointsRetryJob() {
  if (timer || env.vincuRetryIntervalMs <= 0) return;
  timer = setInterval(run, env.vincuRetryIntervalMs);
  timer.unref?.();
}

export function stopVincuPointsRetryJob() {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
}
