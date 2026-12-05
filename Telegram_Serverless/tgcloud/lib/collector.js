/**
 * MiroNime — channel collector helpers:
 *   - dynamic translator alias matching ("میرونیمه", "یوتا", ...)
 *   - link / sub-source parser
 *   - Topic alert when a matched post has NO download link
 */

import { db } from 'sdk';
import { sendMessage } from './telegram.js';

export function extractAliases(postText, aliases) {
  const text = postText || '';
  const hits = [];
  for (const alias of aliases || []) {
    if (!alias) continue;
    // word-boundary-ish, case-insensitive for Persian/Arabic script too.
    const re = new RegExp(escapeRegExp(alias), 'i');
    if (re.test(text)) hits.push(alias);
  }
  return hits;
}

export function extractLinks(text) {
  const urlRegex = /https?:\/\/[^\s]+/g;
  const links = [];
  let m;
  while ((m = urlRegex.exec(text || ''))) links.push(m[0]);
  return links;
}

export function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function findMatchedTranslator(channelId, messageText) {
  const rows = await db.select('*').from('translators').where('is_active', 1);
  let best = null;
  let bestHits = 0;
  for (const row of rows) {
    let aliases = [];
    try {
      aliases = JSON.parse(row.aliases_json || '[]');
    } catch {
      aliases = [];
    }
    const hits = extractAliases(messageText, aliases);
    if (hits.length > bestHits) {
      bestHits = hits.length;
      best = row;
    }
  }
  return bestHits > 0 ? best : null;
}

/**
 * Send a Topic alert to the admin group when a matched translator post has no
 * download link. Uses topic_group_id / missing_link_topic_id from settings.
 */
export async function alertMissingLink({ channelId, messageId, rawText, matchedTranslator, settings }) {
  const topicGroupId = settings && settings.topic_group_id ? settings.topic_group_id : null;
  const missingTopicId = settings && settings.missing_link_topic_id ? settings.missing_link_topic_id : null;
  if (!topicGroupId || !missingTopicId) return;

  const name = matchedTranslator ? matchedTranslator.name : 'ناشناس';
  const text = [
    '⚠️ پستی بدون لینک دانلود شناسایی شد',
    '',
    `مترجم: ${name}`,
    `کانال: ${channelId}`,
    `پیام: ${messageId}`,
    `متن: ${(rawText || '').slice(0, 400)}`,
  ].join('\n');

  await sendMessage({ chatId: topicGroupId, text, messageThreadId: Number(missingTopicId) || undefined });
}

export async function indexChannelPost({ channelId, messageId, rawText, matchedTranslator, links, coverUrl }) {
  const status = links && links.length ? 'indexed' : 'missing_link';
  const now = Date.now();
  const [row] = await db
    .insert({
      channel_id: channelId,
      message_id: messageId,
      raw_text: rawText || null,
      matched_translator_id: matchedTranslator ? matchedTranslator.id : null,
      extracted_links_json: JSON.stringify(links || []),
      cover_url: coverUrl || null,
      status,
      created_at: now,
    })
    .into('channel_posts')
    .returning('id');
  return row;
}
