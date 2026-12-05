/**
 * MiroNime — offline test for Persian genre mapping (mirrors cloudflare-worker
 * services/persianGenres.ts). Pure logic, no sdk.
 *
 * Run: node tests/cloudflare_genres.test.mjs
 */

import assert from 'node:assert';

const DICT = {
  action: { fa: 'اکشن', kind: 'genre' },
  'slice of life': { fa: 'برش از زندگی', kind: 'genre' },
  isekai: { fa: 'ایسکای', kind: 'theme' },
  seinen: { fa: 'سینن', kind: 'demographic' },
  mecha: { fa: 'مکا', kind: 'theme' },
  psychological: { fa: 'روان‌شناختی', kind: 'theme' },
};

const norm = (s) => s.trim().toLowerCase().replace(/[_/]+/g, ' ').replace(/\s+/g, ' ');
function translateGenre(en) {
  const key = norm(en);
  const hit = DICT[key];
  if (hit) return { en, fa: hit.fa, kind: hit.kind };
  return { en, fa: en, kind: 'unknown' };
}
function translateGenres(list) {
  const out = [];
  for (const raw of list) {
    if (!raw) continue;
    const fa = translateGenre(raw).fa;
    if (!out.includes(fa)) out.push(fa);
  }
  return out;
}

let passed = 0, failed = 0;
function ok(name, fn) {
  try { fn(); passed++; console.log(`PASS ${name}`); }
  catch (e) { failed++; console.error(`FAIL ${name}: ${e.message}`); }
}

ok('translateGenre maps known MAL terms', () => {
  assert.strictEqual(translateGenre('Action').fa, 'اکشن');
  assert.strictEqual(translateGenre('Slice of Life').fa, 'برش از زندگی');
  assert.strictEqual(translateGenre('Isekai').fa, 'ایسکای');
  assert.strictEqual(translateGenre('Seinen').fa, 'سینن');
});

ok('translateGenre falls back to English for unknown', () => {
  assert.strictEqual(translateGenre('WeirdGenreX').fa, 'WeirdGenreX');
});

ok('translateGenres dedupes and preserves order', () => {
  const out = translateGenres(['Action','action','Slice of Life','Action','Isekai']);
  assert.deepStrictEqual(out, ['اکشن','برش از زندگی','ایسکای']);
});

ok('translateGenres skips null/undefined', () => {
  assert.deepStrictEqual(translateGenres([null, undefined, 'Action']), ['اکشن']);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
