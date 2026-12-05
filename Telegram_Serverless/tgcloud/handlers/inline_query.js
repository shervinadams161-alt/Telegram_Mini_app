/**
 * MiroNime — handlers/inline_query.js
 * Handles inline queries (anime search from the bot's inline field).
 */

import { db } from 'sdk';

export default async function handleInlineQuery(query, ctx) {
  const text = (query.query || '').trim();
  const results = [];

  if (text.length >= 2) {
    const rows = await db
      .select('id', 'title_fa', 'title_en', 'cover_url')
      .from('anime')
      .where('is_published', 1)
      .limit(10);
    for (const row of rows) {
      results.push({
        type: 'article',
        id: String(row.id),
        title: row.title_fa || row.title_en,
        description: 'میرونیمه — انیمه با زیرنویس فارسی',
        input_message_content: {
          message_text: `🎬 ${row.title_fa || row.title_en}\nmirone: /anime/${row.id}`,
        },
      });
    }
  }

  // Answer inline query (empty array is fine).
  return { results, cache_time: 300, is_personal: true };
}
