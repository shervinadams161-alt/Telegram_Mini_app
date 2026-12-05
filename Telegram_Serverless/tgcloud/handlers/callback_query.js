/**
 * MiroNime — handlers/callback_query.js
 * Handles inline keyboard button presses (watchlist toggle, vote, kudos, etc.)
 * routed from the Mini App / bot.
 */

import { api } from 'sdk';

export default async function handleCallbackQuery(query, ctx) {
  const data = query.data || '';
  const chatInstance = query.chat_instance;
  const message = query.message;

  // Acknowledge the callback to remove the loading state on the button.
  await api.answerCallbackQuery({ callback_query_id: query.id });

  // Route by data prefix. Actual state changes are performed by endpoints
  // called from the Mini App; here we only handle bot-originated flows.
  if (data.startsWith('watchlist:')) {
    // e.g. watchlist:add:<animeId> — best-effort; Mini App endpoints are source of truth.
    return;
  }
  if (data.startsWith('vote:')) {
    return;
  }
  if (data.startsWith('kudos:')) {
    return;
  }
}
