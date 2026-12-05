/**
 * MiroNime — thin wrapper around the Telegram Mini App SDK.
 * Degrades gracefully in a plain browser (dev).
 */

export function tg(): any | null {
  return typeof window !== 'undefined' ? (window.Telegram?.WebApp ?? null) : null;
}

/** Raw initData — the ONLY thing the backend trusts (platform verifies it). */
export function getInitData(): string {
  return tg()?.initData ?? '';
}

/** Untrusted user object for instant UI painting. */
export function getTgUser() {
  return tg()?.initDataUnsafe?.user ?? null;
}

export function getStartParam(): string | undefined {
  return tg()?.initDataUnsafe?.start_param;
}

export function isTelegram(): boolean {
  return Boolean(getInitData());
}

export function initTelegram(): void {
  const w = tg();
  if (!w) return;
  w.ready();
  w.expand();
  try {
    w.setHeaderColor(w.themeParams?.bg_color ?? '#0f0f13');
    w.setBackgroundColor(w.themeParams?.bg_color ?? '#0f0f13');
  } catch { /* older clients */ }
  applyThemeVars(w);
}

export function applyThemeVars(w = tg()): void {
  if (!w || typeof document === 'undefined') return;
  const root = document.documentElement;
  const tp = w.themeParams || {};
  const map: Record<string, string | undefined> = {
    '--tg-bg': tp.bg_color,
    '--tg-text': tp.text_color,
    '--tg-hint': tp.hint_color,
    '--tg-link': tp.link_color,
    '--tg-button': tp.button_color,
    '--tg-button-text': tp.button_text_color,
    '--tg-secondary-bg': tp.secondary_bg_color,
  };
  for (const [k, v] of Object.entries(map)) {
    if (v) root.style.setProperty(k, v);
  }
}

export function haptic(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'light'): void {
  tg()?.HapticFeedback?.impactOccurred?.(style);
}

export function shareToStory(mediaUrl: string, text?: string): void {
  tg()?.shareToStory?.(mediaUrl, text ? { text } : undefined);
}
