/**
 * MiroNime — storage bridge to Cloudflare Worker R2 media endpoints.
 *
 * tgcloud `fetch` is textual-only (max 32 MB) and handlers cannot upload raw
 * file bytes natively, so cover/avatar upload & caching go through the
 * Cloudflare Worker + R2. This module is the client side of that bridge.
 */

import { cloudflareFetch } from './cloudflareBridge.js';

export async function requestPresignedUpload({ key, contentType }) {
  return cloudflareFetch('/api/admin/media/presign', { key, content_type: contentType }, { method: 'POST' });
}

export async function cacheRemoteImage({ remoteUrl, prefix = 'covers' }) {
  return cloudflareFetch('/api/admin/media/cache', { remote_url: remoteUrl, prefix }, { method: 'POST' });
}

export async function publicMediaUrl({ key }) {
  return cloudflareFetch('/api/admin/media/url', { key });
}

export async function deleteMedia({ key }) {
  return cloudflareFetch('/api/admin/media/delete', { key }, { method: 'DELETE' });
}
