/**
 * MiroNime — endpoints/deliverEpisode.js
 * Delivers video from private archive channel to DM via copyMessage / file_id
 * + Sub-Source links.
 */

import { db } from 'sdk';
import { requireUser } from '../lib/auth.js';
import { copyMessage, sendDocument } from '../lib/telegram.js';
import { isAdmin } from '../lib/permissions.js';

export default async function deliverEpisode(input, ctx) {
  const user = requireUser(ctx);
  const episodeId = Number(input && input.episode_id);
  const useSubSource = Boolean(input && input.sub_source);
  if (!episodeId) throw new Error('episode_id required');

  const episode = await db.select('*').from('episodes').where('id', episodeId).first();
  if (!episode) throw new Error('episode not found');

  const anime = await db.select('archive_channel_id').from('anime').where('id', episode.anime_id).first();
  // Actually archive channel is in settings; fetch settings.
  const settings = await db.select('*').from('settings').where('id', 1).first();

  // If user requests a sub-source link, return it (no copyMessage needed).
  if (useSubSource) {
    const sub = await db
      .select('*')
      .from('sub_sources')
      .where('anime_id', episode.anime_id)
      .where('episode_id', episodeId)
      .first();
    if (sub) {
      return { ok: true, kind: 'sub_source', url: sub.url, label: sub.label, format: sub.format };
    }
    throw new Error('sub source not found');
  }

  // Deliver via copyMessage from archive channel to user's DM.
  if (episode.tg_channel_msg_id && episode.tg_file_id && settings && settings.archive_channel_id) {
    try {
      await copyMessage({
        fromChatId: settings.archive_channel_id,
        chatId: user.tg_id,
        messageId: episode.tg_channel_msg_id,
      });
      return { ok: true, kind: 'copy_message', file_id: episode.tg_file_id };
    } catch (e) {
      // Fallback: send document by file_id directly.
      try {
        await sendDocument({ chatId: user.tg_id, fileId: episode.tg_file_id, caption: episode.title });
        return { ok: true, kind: 'send_document', file_id: episode.tg_file_id };
      } catch (e2) {
        throw new Error('could not deliver episode');
      }
    }
  }

  // No file_id — offer sub-source link if present.
  const sub = await db
    .select('*')
    .from('sub_sources')
    .where('anime_id', episode.anime_id)
    .where('episode_id', episodeId)
    .first();
  if (sub) {
    return { ok: true, kind: 'sub_source', url: sub.url, label: sub.label, format: sub.format };
  }

  throw new Error('episode file not available');
}
