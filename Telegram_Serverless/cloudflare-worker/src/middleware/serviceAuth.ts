/**
 * MiroNime Cloudflare Worker — service authentication.
 *
 * Constant-time verification of the X-MiroNime-Secret header that tgcloud
 * sends on every sdk.fetch call. Secrets (GEMINI_API_KEY, R2 keys, …) live
 * exclusively in Cloudflare Worker Secrets — never in tgcloud.
 */

import type { Env } from '../types/env';

/** Constant-time string comparison to mitigate timing attacks. */
function constantTimeEq(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export interface ServiceAuthMiddleware {
  (c: any, next: () => Promise<unknown>): Promise<unknown>;
}

export function serviceAuth(env: Env): ServiceAuthMiddleware {
  return async (c, next) => {
    const expected = env.INTERNAL_SHARED_SECRET;
    if (!expected) {
      console.error('[serviceAuth] INTERNAL_SHARED_SECRET not configured');
      return c.json({ ok: false, error: 'server misconfigured' }, 500);
    }

    const provided = c.req.header('x-mironime-secret') ?? '';
    if (!constantTimeEq(provided, expected)) {
      return c.json({ ok: false, error: 'unauthorized service call' }, 401);
    }

    await next();
  };
}
