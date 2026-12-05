/**
 * MiroNime — offline tests for collector link / Topic-alert logic.
 * Run: node --experimental-loader tests/_loader.mjs tests/collector.test.mjs
 */

import { db } from 'sdk';
import assert from 'node:assert';
import {
  extractAliases, extractLinks, escapeRegExp, findMatchedTranslator,
  indexChannelPost,
} from '../tgcloud/lib/collector.js';

let passed = 0, failed = 0;
function ok(name, fn) {
  try { fn(); passed++; console.log(`PASS ${name}`); }
  catch (e) { failed++; console.error(`FAIL ${name}: ${e.message}`); }
}

ok('extractAliases matches Persian aliases case-insensitively', () => {
  const hits = extractAliases('پست جدید از میرونیمه و یوتا', ['میرونیمه','یوتا','Yuta']);
  assert.deepStrictEqual(hits.sort(), ['میرونیمه','یوتا']);
});

ok('extractAliases returns empty when no match', () => {
  assert.deepStrictEqual(extractAliases('بدون مترجم}', ['میرونیمه','یوتا'], ), []);
});

ok('extractLinks pulls http(s) URLs', () => {
  const links = extractLinks('دانلود: https://t.me/mironime/100 و http://example.com/x');
  assert.deepStrictEqual(links, ['https://t.me/mironime/100','http://example.com/x']);
});

ok('escapeRegExp escapes regex metacharacters', () => {
  assert.strictEqual(escapeRegExp('a.b+c'), 'a\\.b\\+c');
});

ok('findMatchedTranslator picks best alias match', async () => {
  await db.insert({
    id: 1, name: 'مترجم اول', aliases_json: JSON.stringify(['میرونیمه','یوتا']),
    is_active: 1, created_at: Date.now(), updated_at: Date.now(),
  }).into('translators');
  const t = await findMatchedTranslator('channel_1', 'پست از میرونیمه');
  assert.ok(t);
  assert.strictEqual(t.name, 'مترجم اول');
});

ok('indexChannelPost sets missing_link when no links', async () => {
  const row = await indexChannelPost({ channelId: 'c1', messageId: 42, rawText: 'متن فقط', matchedTranslator: null, links: [], coverUrl: null });
  assert.strictEqual(row.status, 'missing_link');
  const row2 = await indexChannelPost({ channelId: 'c1', messageId: 43, rawText: 'متن لینک https://t.me/x', matchedTranslator: null, links: ['https://t.me/x'], coverUrl: null });
  assert.strictEqual(row2.status, 'indexed');
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
