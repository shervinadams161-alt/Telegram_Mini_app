/**
 * MiroNime Cloudflare Worker — R2 media caching & presigned uploads.
 *
 * Solves tgcloud's textual-only fetch (max 32 MB, no raw file bytes in
 * handlers): covers & avatars are mirrored into R2 permanently, and the
 * Worker issues Presigned PUT URLs (SigV4) for direct browser→R2 uploads.
 */

import type { Env } from '../types/env';

const enc = new TextEncoder();

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png',
  'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif',
};
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function hex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function sha256Hex(data: string | ArrayBuffer): Promise<string> {
  const buf = typeof data === 'string' ? enc.encode(data) : data;
  return hex(await crypto.subtle.digest('SHA-256', buf));
}
async function hmac(key: BufferSource, data: string): Promise<ArrayBuffer> {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(data));
}

export function buildObjectKey(prefix: string, ext: string, userId?: number): string {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const owner = userId ? `${userId}-` : '';
  return `${prefix.replace(/^\/+|\/+$/g, '')}/${y}/${m}/${owner}${crypto.randomUUID()}.${ext}`;
}

export function publicUrl(env: Env, key: string): string {
  const base = (env.R2_PUBLIC_BASE || '').replace(/\/+$/, '');
  if (base) return `${base}/${key}`;
  if (String(env.R2_SERVE_VIA_WORKER).toLowerCase() === 'true') {
    return `${(env.API_BASE || '').replace(/\/+$/, '')}/media/${key}`;
  }
  return `${(env.API_BASE || '').replace(/\/+$/, '')}/media/${key}`;
}

export function isPresignConfigured(env: Env): boolean {
  return Boolean(env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY);
}
function r2BucketName(env: Env): string { return env.R2_BUCKET || 'mironime-media'; }

/** Create a presigned PUT URL for direct browser → R2 upload (SigV4 query auth). */
export async function presignPut(
  env: Env,
  key: string,
  contentType: string,
  expiresIn = 900,
): Promise<{ url: string; key: string; publicUrl: string; headers: Record<string, string> }> {
  if (!isPresignConfigured(env)) throw new Error('presign_not_configured');
  const accountId = env.R2_ACCOUNT_ID!;
  const accessKeyId = env.R2_ACCESS_KEY_ID!;
  const secret = env.R2_SECRET_ACCESS_KEY!;
  const bucket = r2BucketName(env);
  const host = `${accountId}.r2.cloudflarestorage.com`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const path = `/${bucket}/${key}`;
  const signedHeaders = 'content-type;host';
  const canonicalQuery =
    `X-Amz-Algorithm=AWS4-HMAC-SHA256` +
    `&X-Amz-Credential=${encodeURIComponent(`${accessKeyId}/${credentialScope}`)}` +
    `&X-Amz-Date=${amzDate}` +
    `&X-Amz-Expires=${expiresIn}` +
    `&X-Amz-SignedHeaders=${encodeURIComponent(signedHeaders)}`;
  const canonicalHeaders = `content-type:${contentType}\nhost:${host}\n`;
  const canonicalRequest = ['PUT', path, canonicalQuery, canonicalHeaders, signedHeaders, 'UNSIGNED-PAYLOAD'].join('\n');
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, await sha256Hex(canonicalRequest)].join('\n');
  const kDate = await hmac(enc.encode(`AWS4${secret}`), dateStamp);
  const kRegion = await hmac(kDate, 'auto');
  const kService = await hmac(kRegion, 's3');
  const kSigning = await hmac(kService, 'aws4_request');
  const signature = hex(await hmac(kSigning, stringToSign));
  return {
    url: `https://${host}${path}?${canonicalQuery}&X-Amz-Signature=${signature}`,
    key,
    publicUrl: publicUrl(env, key),
    headers: { 'Content-Type': contentType },
  };
}

/** Upload raw bytes through the R2 binding (fallback / server-side). */
export async function putObject(
  env: Env,
  key: string,
  body: ArrayBuffer | ReadableStream | string,
  contentType: string,
  cacheSeconds = 31_536_000,
): Promise<{ key: string; publicUrl: string; size: number }> {
  const size = typeof body === 'string' ? new TextEncoder().encode(body).byteLength : body instanceof ArrayBuffer ? body.byteLength : 0;
  await env.MEDIA_BUCKET.put(key, body, { httpMetadata: { contentType, cacheControl: `public, max-age=${cacheSeconds}, immutable` } });
  return { key, publicUrl: publicUrl(env, key), size };
}

/** Download a remote image (Jikan cover / t.me/s) and mirror into R2. Best-effort. */
export async function mirrorRemoteImage(env: Env, remoteUrl: string, prefix = 'covers'): Promise<string | null> {
  try {
    const res = await fetch(remoteUrl, { headers: { 'user-agent': 'MiroNimeBot/1.0' }, cf: { cacheTtl: 86400, cacheEverything: true } });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') ?? 'image/jpeg').split(';')[0].trim();
    const ext = ALLOWED_IMAGE_TYPES[contentType];
    if (!ext) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength > MAX_IMAGE_BYTES) return null;
    const key = buildObjectKey(prefix, ext);
    const up = await putObject(env, key, buf, contentType);
    return up.publicUrl;
  } catch (e) {
    console.warn('[r2] mirror failed', remoteUrl, e);
    return null;
  }
}

export async function deleteObject(env: Env, key: string): Promise<boolean> {
  try { await env.MEDIA_BUCKET.delete(key); return true; } catch { return false; }
}

export function validateImageUpload(contentType: string, size: number): { ok: true; ext: string } | { ok: false; msg: string } {
  const ext = ALLOWED_IMAGE_TYPES[contentType?.toLowerCase()];
  if (!ext) return { ok: false, msg: 'فقط عکس (JPG، PNG، WebP، GIF یا AVIF) قبوله.' };
  if (size > MAX_IMAGE_BYTES) return { ok: false, msg: 'حجم عکس باید کمتر از ۸ مگابایت باشه.' };
  return { ok: true, ext };
}
