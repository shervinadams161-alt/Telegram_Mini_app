/**
 * MiroNime — endpoints/adminMedia.js
 * Requests R2 presigned upload URL / image caching via Cloudflare Worker.
 */

import { db } from 'sdk';
import { requireAdmin } from '../lib/permissions.js';
import { requestPresignedUpload, cacheRemoteImage, publicMediaUrl, deleteMedia } from '../lib/storage.js';

export default async function adminMedia(input, ctx) {
  await requireAdmin(ctx);
  const action = (input && input.action) || 'presign';

  if (action === 'presign') {
    const key = (input && input.key) || '';
    const contentType = (input && input.content_type) || 'image/jpeg';
    if (!key) throw new Error('key required');
    const res = await requestPresignedUpload({ key, contentType });
    return { ok: true, ...res };
  }

  if (action === 'cache') {
    const remoteUrl = input && input.remote_url;
    const prefix = input && input.prefix || 'covers';
    if (!remoteUrl) throw new Error('remote_url required');
    const res = await cacheRemoteImage({ remoteUrl, prefix });
    return { ok: true, ...res };
  }

  if (action === 'url') {
    const key = input && input.key;
    if (!key) throw new Error('key required');
    const res = await publicMediaUrl({ key });
    return { ok: true, ...res };
  }

  if (action === 'delete') {
    const key = input && input.key;
    if (!key) throw new Error('key required');
    await deleteMedia({ key });
    return { ok: true };
  }

  throw new Error('unknown action');
}
