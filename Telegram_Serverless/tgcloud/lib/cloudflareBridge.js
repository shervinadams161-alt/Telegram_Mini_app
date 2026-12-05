/**
 * MiroNime — sdk.fetch client calling the Cloudflare Worker microservice.
 *
 * Secured by X-MiroNime-Secret header (constant-time checked in the Worker).
 * All secrets (GEMINI_API_KEY, OPENAI_API_KEY, R2 creds) live ONLY in the
 * Worker — never here.
 */

import { secrets } from './secrets.js';
import { fetch } from 'sdk';

export async function cloudflareFetch(path, body = {}, opts = {}) {
  const base = secrets.CLOUDFLARE_WORKER_BASE_URL || '';
  if (!base) throw new Error('CLOUDFLARE_WORKER_BASE_URL not configured');
  const url = base.replace(/\/+$/, '') + path;

  const headers = {
    'content-type': 'application/json',
    'x-mironime-secret': secrets.INTERNAL_SHARED_SECRET,
  };

  const init = {
    method: opts.method || 'POST',
    headers,
    body: opts.method === 'GET' || opts.method === 'HEAD' ? undefined : JSON.stringify(body),
  };

  const res = await fetch(url, init);
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Cloudflare Worker ${path} failed: ${res.status} ${txt.slice(0, 200)}`);
  }
  return res.json();
}
