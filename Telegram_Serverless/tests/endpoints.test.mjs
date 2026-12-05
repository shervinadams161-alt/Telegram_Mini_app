/**
 * MiroNime — offline tests for tgcloud endpoints (mock sdk & sdk/db).
 *
 * Run: node --experimental-loader tests/_loader.mjs tests/endpoints.test.mjs
 */

import { db, EndpointError } from 'sdk';
import assert from 'node:assert';

let passed = 0, failed = 0;
function ok(name, fn) {
  try { fn(); passed++; console.log(`PASS ${name}`); }
  catch (e) { failed++; console.error(`FAIL ${name}: ${e.message}`); }
}

// ---- Seed users via mock db ----
await db.insert({
  tg_id: 111, username: 'alice', first_name: 'Alice', role: 'user',
  referral_code: 'ref_111', bonus_votes: 0, joined_channel: 1,
  created_at: Date.now(), updated_at: Date.now(),
}).into('users');
await db.insert({
  tg_id: 222, username: 'admin1', first_name: 'Admin', role: 'admin',
  referral_code: 'ref_222', bonus_votes: 0, joined_channel: 1,
  created_at: Date.now(), updated_at: Date.now(),
}).into('users');
await db.insert({
  tg_id: 333, username: 'voter', first_name: 'Voter', role: 'user',
  referral_code: 'ref_333', bonus_votes: 0, joined_channel: 1,
  created_at: Date.now(), updated_at: Date.now(),
}).into('users');
await db.insert({
  id: 1, mal_id: 5114, title_en: 'Fullmetal Alchemist: Brotherhood',
  title_fa: 'فلت metal آ Renj ...', cover_url: '', synopsis_en: 'Two brothers...',
  synopsis_fa: '', synopsis_source: 'none', genres_fa_json: JSON.stringify(['اکشن','ماجراجویی']),
  genres_en_json: JSON.stringify(['Action','Adventure']), status: 'finished', score: 9.1,
  season_key: 'spring-2009', is_published: 1, created_at: Date.now(), updated_at: Date.now(),
}).into('anime');

ok('authSync creates/updates user + admin flag', async () => {
  const { authSync } = await import('../tgcloud/endpoints/authSync.js');
  const res = await authSync({}, { initData: { user: { id: 222, first_name: 'Admin', username: 'admin1' }, start_param: undefined } });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.user.isAdmin, true);
  assert.strictEqual(res.user.tg_id, 222);
});

ok('authSync requires verified user', async () => {
  const { authSync } = await import('../tgcloud/endpoints/authSync.js');
  assert.rejects(() => authSync({}, { initData: {} }), EndpointError);
});

ok('getAnimes returns published anime + genre filter', async () => {
  const { default: getAnimes } = await import('../tgcloud/endpoints/getAnimes.js');
  const res = await getAnimes({ search: '', genres: [], limit: 25, offset: 0 }, { initData: { user: { id: 111 } } });
  assert.strictEqual(res.ok, true);
  assert.ok(Array.isArray(res.animes));
  assert.ok(res.animes.some(a => a.title_fa));
});

ok('submitVote enforces one vote per (user, mal, season)', async () => {
  const { default: submitVote } = await import('../tgcloud/endpoints/submitVote.js');
  const ctx = { initData: { user: { id: 333 } } };
  const r1 = await submitVote({ mal_id: 5114, season_key: 'spring-2009' }, ctx);
  assert.strictEqual(r1.ok, true);
  const r2 = await submitVote({ mal_id: 5114, season_key: 'spring-2009' }, ctx);
  assert.strictEqual(r2.voted, true);
  assert.strictEqual(r2.message, 'قبلاً برای این انیمه رأی داده‌ای.');
});

ok('submitVote enforces daily quota', async () => {
  const { default: submitVote } = await import('../tgcloud/endpoints/submitVote.js');
  const ctx = { initData: { user: { id: 333 } } };
  // Insert 5 votes today to hit limit
  const today = Math.floor(new Date().setUTCHours(0,0,0,0)/1000);
  for (let i = 0; i < 5; i++) {
    await db.insert({ user_tg_id: 333, mal_id: 9000+i, season_key: 'spring-2009', created_at: today }).into('translation_votes');
  }
  const r = await submitVote({ mal_id: 9999, season_key: 'spring-2009' }, ctx);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.code, 'VOTE_QUOTA_EXCEEDED');
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
