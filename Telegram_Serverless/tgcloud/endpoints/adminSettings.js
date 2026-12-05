/**
 * MiroNime — endpoints/adminSettings.js
 * App name, logo, rules, channel IDs, Topic Group ID & thread_id.
 */

import { db } from 'sdk';
import { requireAdmin } from '../lib/permissions.js';
import { updateSettings } from '../lib/settings.js';

export default async function adminSettings(input, ctx) {
  await requireAdmin(ctx);

  const allowed = [
    'app_name', 'app_tagline', 'logo_url', 'rules_text', 'about_text',
    'main_channel_id', 'main_channel_username', 'archive_channel_id', 'archive_channel_username',
    'admin_group_id', 'topic_group_id', 'missing_link_topic_id',
    'membership_gate', 'referral_votes_bonus', 'daily_vote_limit', 'vip_price_stars',
    'vip_bonus_votes', 'vip_days', 'collector_batch_size', 'public_url',
  ];
  const patch = {};
  for (const key of allowed) {
    if (input && input[key] !== undefined) patch[key] = input[key];
  }
  if (Object.keys(patch).length === 0) throw new Error('no fields to update');

  await updateSettings(patch);
  return { ok: true };
}
