/**
 * MiroNime — backend permission guards.
 *
 * Admin rights are decided SERVER-SIDE only: from ADMIN_TG_IDS (secrets.js)
 * and/or users.role === 'admin'. The frontend is NEVER trusted for isAdmin.
 */

import { db } from 'sdk';
import { secrets } from './secrets.js';

let _adminIds = null;

export function adminTgIds() {
  if (_adminIds) return _adminIds;
  const raw = secrets.ADMIN_TG_IDS || '';
  _adminIds = new Set(
    String(raw)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number)
      .filter((n) => Number.isFinite(n)),
  );
  return _adminIds;
}

export function isAdminTgId(tgId) {
  if (tgId == null) return false;
  return adminTgIds().has(Number(tgId));
}

/** Backend admin check combining secrets list + users.role. */
export async function isAdmin(ctxOrTgId, dbTx) {
  const database = dbTx || db;
  const tgId =
    ctxOrTgId && ctxOrTgId.initData && ctxOrTgId.initData.user
      ? Number(ctxOrTgId.initData.user.id)
      : Number(ctxOrTgId);
  if (isAdminTgId(tgId)) return true;
  const row = await database
    .select('role')
    .from('users')
    .where('tg_id', tgId)
    .first();
  return Boolean(row && row.role === 'admin');
}

/**
 * Throw EndpointError unless the caller is an admin. Use at the start of every
 * admin* endpoint.
 */
export async function requireAdmin(ctx) {
  const EndpointError = (await import('sdk')).EndpointError;
  const ok = await isAdmin(ctx);
  if (!ok) {
    throw new EndpointError('دسترسی فقط برای ادمین‌ها است.', { code: 'ADMIN_REQUIRED' });
  }
  return true;
}
