/**
 * MiroNime — endpoints/adminDashboard.js
 * Admin dashboard stats.
 */

import { db } from 'sdk';
import { requireAdmin } from '../lib/permissions.js';

export default async function adminDashboard(input, ctx) {
  await requireAdmin(ctx);

  const [userCount] = await db.select('count(*) as c').from('users');
  const [animeCount] = await db.select('count(*) as c').from('anime').where('is_published', 1);
  const [epCount] = await db.select('count(*) as c').from('episodes').where('is_released', 1);
  const [voteCount] = await db.select('count(*) as c').from('translation_votes');
  const [pendingForms] = await db.select('count(*) as c').from('form_submissions').where('status', 'pending');
  const [pendingRequests] = await db.select('count(*) as c').from('requests').where('status', 'pending');

  return {
    ok: true,
    stats: {
      users: Number(userCount.c),
      animes: Number(animeCount.c),
      episodes: Number(epCount.c),
      votes: Number(voteCount.c),
      pending_forms: Number(pendingForms.c),
      pending_requests: Number(pendingRequests.c),
    },
  };
}
