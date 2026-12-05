/**
 * MiroNime — settings table helpers (singleton row id = 1).
 */

import { db } from 'sdk';

export const SETTINGS_ID = 1;

export async function getSettings() {
  const row = await db.select('*').from('settings').where('id', SETTINGS_ID).first();
  return row || null;
}

export async function updateSettings(patch) {
  const now = Date.now();
  const row = await db
    .update({ ...patch, updated_at: now })
    .from('settings')
    .where('id', SETTINGS_ID);
  return row;
}

/** Ensure a default settings row exists (idempotent). */
export async function ensureDefaults() {
  const exists = await getSettings();
  if (exists) return exists;
  await db.insert({
    id: SETTINGS_ID,
    created_at: Date.now(),
    updated_at: Date.now(),
  }).into('settings');
  return getSettings();
}
