/**
 * MiroNime Cloudflare Worker — AI casual Persian synopsis translator.
 *
 * Translates MAL English synopses into natural, engaging casual conversational
 * Persian (فارسی محاوره‌ای و خودمانی). Providers: GEMINI_API_KEY or
 * OPENAI_API_KEY (Cloudflare Secrets). Graceful degradation to a fallback.
 * Caches in KV (30 days). Never throws.
 */

const SYSTEM_PROMPT = `تو «میرونیمه» هستی، مترجم و ویراستار فارسی یک تیم ترجمه‌ی انیمه.
وظیفه: خلاصه‌ی انگلیسی انیمه (خلاصه‌ی MyAnimeList) رو به فارسی **محاوره‌ای، شیرین و اوتاکویی** برگردون.

قواعد سخت:
- لحن: مثل یه آتاکوی فارسی‌زبان که داره برای رفیقش تعریف می‌کنه. محاوره‌ای («می‌خواد»، «یه»، «داستانش این‌طوریه»)، هرگز رسمی و اداری.
- اصطلاحات انیمه‌ای رو حفظ کن: ایسکای، شونن، مکا، هارم، سینن، برش از زندگی، آتاکو، اوست.
- اسم کاراکترها و انیمه‌ها رو ترنسلیت کن (نه ترجمه‌ی معنی).
- اسپویل نکن، اضافه‌گویی نکن، پایان داستان رو لو نده.
- بین ۲ تا ۴ جمله. بین ۲۵۰ تا ۵۰۰ کاراکتر. بدون مقدمه، بدون «خلاصه:»، بدون تیتر.
- از ایموجی استفاده نکن. از گیومه‌ی فارسی «» استفاده کن.
- اگر متن انگلیسی خالی یا بی‌معنی بود، فقط بنویس: «توضیحی برای این انیمه ثبت نشده.
فقط و فقط متن فارسی نهایی رو برگردون.`;

/** clean MAL boilerplate. */
export function cleanSynopsis(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replace(/\[Written by[^\]]*\]/gi, '')
    .replace(/\(Source:[^)]*\)/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([.,!?])\s*/g, '$1 ')
    .trim();
}

function isBadPersian(input: string | null | undefined): boolean {
  if (!input) return true;
  const t = input.trim();
  if (t.length < 20) return true;
  const latin = (t.match(/[A-Za-z]/g) ?? []).length;
  const persian = (t.match(/[\u0600-\u06FF]/g) ?? []).length;
  return persian < latin;
}

async function sha1(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function callGemini(env: any, prompt: string): Promise<string | null> {
  const key = env.GEMINI_API_KEY;
  if (!key) return null;
  const model = env.AI_MODEL || 'gemini-2.0-flash';
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.9, topP: 0.95, maxOutputTokens: 512 },
        safetySettings: [],
      }),
    },
  );
  if (!res.ok) return null;
  const j: any = await res.json();
  const text = (j.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? '').join('').trim();
  return text || null;
}

async function callOpenAI(env: any, prompt: string): Promise<string | null> {
  const key = env.OPENAI_API_KEY;
  if (!key) return null;
  const base = (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = env.OPENAI_MODEL || 'gpt-4o-mini';
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0.9,
      max_tokens: 600,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) return null;
  const j: any = await res.json();
  return j.choices?.[0]?.message?.content?.trim() || null;
}

function buildPrompt(raw: string, opts: { titleFa?: string; genresFa?: string[] }): string {
  const parts = [`عنوان فارسی: ${opts.titleFa ?? '-'}`];
  if (opts.genresFa?.length) parts.push(`ژانرها: ${opts.genresFa.join('، ')}`);
  parts.push('---', 'خلاصه‌ی انگلیسی:', raw);
  return parts.join('\n');
}

function sanitizeOutput(text: string): string {
  return text
    .replace(/^```[a-z]*\s*/i, '')
    .replace(/```$/g, '')
    .replace(/^(خلاصه|ترجمه|فارسی)\s*[:：]\s*/i, '')
    .replace(/[\u200c]{2,}/g, '\u200c')
    .trim()
    .slice(0, 900);
}

export interface TranslateOptions {
  titleFa?: string;
  genresFa?: string[];
  force?: boolean;
}

export interface TranslateResult {
  text: string;
  source: string;
  cached: boolean;
}

/** Translate a synopsis. Never throws. */
export async function translateSynopsis(
  env: any,
  rawSynopsis: string | null | undefined,
  opts: TranslateOptions = {},
): Promise<TranslateResult> {
  const raw = cleanSynopsis(rawSynopsis);
  if (!raw) {
    return { text: 'توضیحی برای این انیمه ثبت نشده.', source: 'fallback', cached: false };
  }

  const cacheKey = `syn:${await sha1(raw.slice(0, 1200))}`;
  if (!opts.force) {
    try {
      const hit = await env.KV.get(cacheKey);
      if (hit && !isBadPersian(hit)) return { text: hit, source: 'cache-kv', cached: true };
    } catch {
      /* KV optional */
    }
  }

  const provider = (env.AI_PROVIDER || 'gemini').toLowerCase();
  let out: string | null = null;
  let source: TranslateResult['source'] = 'fallback';

  if (provider !== 'none') {
    const prompt = buildPrompt(raw, opts);
    try {
      if (provider === 'openai') {
        out = await callOpenAI(env, prompt);
        source = 'ai-openai';
        if (!out) { out = await callGemini(env, prompt); if (out) source = 'ai-gemini'; }
      } else {
        out = await callGemini(env, prompt);
        source = 'ai-gemini';
        if (!out) { out = await callOpenAI(env, prompt); if (out) source = 'ai-openai'; }
      }
    } catch (e) {
      console.warn('[ai] provider error', e);
    }
  }

  if (out) {
    const clean = sanitizeOutput(out);
    if (!isBadPersian(clean)) {
      try {
        await env.KV.put(cacheKey, clean, { expirationTtl: 60 * 60 * 24 * 30 });
      } catch {
        /* ignore */
      }
      return { text: clean, source, cached: false };
    }
  }

  return {
    text: `ترجمه‌ی فارسی این خلاصه هنوز آماده نشده. متن اصلی:\n\n${raw}`,
    source: 'fallback',
    cached: false,
  };
}
