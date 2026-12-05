/**
 * MiroNime — Telegram Serverless authentication helpers.
 *
 * The tgcloud platform verifies Telegram WebApp initData BEFORE an endpoint
 * runs, so ctx.initData.user is already the verified, trusted identity.
 * These helpers read / normalise that verified identity; they do NOT re-do
 * HMAC (the platform already did it).
 */

export function verifiedUser(ctx) {
  if (!ctx || !ctx.initData) return null;
  const u = ctx.initData && ctx.initData.user ? ctx.initData.user : null;
  if (!u) return null;
  return {
    tg_id: Number(u.id),
    username: u.username || null,
    first_name: u.first_name || null,
    last_name: u.last_name || null,
    language_code: u.language_code || 'fa',
    is_premium: Boolean(u.is_premium),
    photo_url: u.photo_url || null,
  };
}

export function requireUser(ctx) {
  const u = verifiedUser(ctx);
  if (!u) {
    const EndpointError = await import('sdk').then((m) => m.EndpointError);
    throw new EndpointError('کاربر شناسایی نشد. لطفاً برنامه را از داخل تلگرام باز کنید.', {
      code: 'NO_USER',
    });
  }
  return u;
}

export function startParam(ctx) {
  if (!ctx || !ctx.initData) return undefined;
  return ctx.initData.start_param || undefined;
}
