/**
 * MiroNime — Telegram Serverless client wrapper.
 *
 * Replaces the old /api fetch layer. Every Mini App → backend call goes through
 * Telegram.WebApp.Serverless.call('<endpointName>', input, callback), which the
 * tgcloud platform authenticates automatically (verified ctx.initData) and maps
 * to tgcloud/endpoints/<endpointName>.js.
 *
 * Endpoint names must match ^[a-zA-Z_][a-zA-Z0-9_]*$ and correspond 1:1 to
 * tgcloud/endpoints/*.js filenames.
 */

export interface ServerlessError {
  message: string;
  code?: string;
  type?: string; // 'ENDPOINT_ERROR' | 'UNAUTHORIZED' | ...
  details?: unknown;
  status?: number;
}

export class ServerlessError extends Error {
  public code?: string;
  public type?: string;
  public details?: unknown;
  public status?: number;
  constructor(message: string, opts: Partial<ServerlessError> = {}) {
    super(message);
    this.name = 'ServerlessError';
    this.code = opts.code;
    this.type = opts.type;
    this.details = opts.details;
    this.status = opts.status;
  }
}

/** Call a tgcloud endpoint by name and return the parsed result. */
export async function serverlessCall<T = unknown>(
  endpoint: string,
  input: Record<string, unknown> = {},
): Promise<{ data: T }> {
  return new Promise((resolve, reject) => {
    const tg = (window as unknown as { Telegram?: { WebApp?: { Serverless?: { call: any } } } }).Telegram
      ?.WebApp?.Serverless;
    if (!tg || !tg.call) {
      reject(new ServerlessError('Telegram.WebApp.Serverless در دسترس نیست. برنامه را در تلگرام باز کنید.', {
        code: 'NO_SERVERLESS',
        status: 0,
      }));
      return;
    }
    tg.call(endpoint, input, (err: ServerlessError | null, result: T | null) => {
      if (err) {
        reject(new ServerlessError(err.message || 'خطای نامشخص از سرور', {
          code: err.code,
          type: err.type,
          details: err.details,
          status: err.type === 'ENDPOINT_ERROR' ? 400 : 500,
        }));
        return;
      }
      resolve({ data: result as T });
    });
  });
}

/** Typed, convenience wrappers for every tgcloud endpoint. */
export const api = {
  // Auth & profile
  authSync: (input?: Record<string, unknown>) => serverlessCall<{ ok: boolean; user: any }>('authSync', input),
  getProfile: () => serverlessCall<{ ok: boolean; profile: any; votes: any; watchlist: any[] }>('getProfile'),

  // Catalog
  getHome: (input?: Record<string, unknown>) => serverlessCall<{ ok: boolean; featured: any[]; latest: any[]; recent_episodes: any[] }>('getHome', input),
  getAnimes: (input?: Record<string, unknown>) => serverlessCall<{ ok: boolean; animes: any[]; has_more: boolean }>('getAnimes', input),
  getAnimeDetail: (input: { id: number }) => serverlessCall<{ ok: boolean; anime: any; episodes: any[]; sub_sources: any[] }>('getAnimeDetail', input),
  getGenres: () => serverlessCall<{ ok: boolean; genres: any[] }>('getGenres'),

  // Seasonal / schedule
  getSeasonal: (input?: Record<string, unknown>) => serverlessCall<{ ok: boolean; season_key: string; items: any[] }>('getSeasonal', input),
  submitVote: (input: { mal_id: number; season_key: string }) => serverlessCall<{ ok: boolean; voted: boolean; message?: string; code?: string }>('submitVote', input),
  getSchedule: (input?: { day_index?: number }) => serverlessCall<{ ok: boolean; day_index: number; day_name: string; items: any[] }>('getSchedule', input),

  // Translators
  getTranslators: () => serverlessCall<{ ok: boolean; translators: any[] }>('getTranslators'),
  getTranslatorDetail: (input: { id: number }) => serverlessCall<{ ok: boolean; translator: any; works: any[] }>('getTranslatorDetail', input),

  // Watchlist / notifications
  updateWatchlist: (input: { anime_id: number; status?: string; progressEp?: number; notifyEnabled?: boolean }) =>
    serverlessCall<{ ok: boolean }>('updateWatchlist', input),
  getNotifications: (input?: Record<string, unknown>) => serverlessCall<{ ok: boolean; notifications: any[] }>('getNotifications', input),

  // Forms / requests / reports
  getForms: (input?: { slug?: string }) => serverlessCall<{ ok: boolean; forms: any[] }>('getForms', input),
  submitForm: (input: { form_slug: string; answers: Record<string, unknown> }) =>
    serverlessCall<{ ok: boolean; submission_id: number; status: string }>('submitForm', input),
  submitRequest: (input: { anime_title: string; mal_url?: string; note?: string }) =>
    serverlessCall<{ ok: boolean; request_id: number; status: string }>('submitRequest', input),
  submitReport: (input: { anime_id?: number; episode_id?: number; reason: string }) =>
    serverlessCall<{ ok: boolean; report_id: number; status: string }>('submitReport', input),

  // Membership & payments
  checkMembership: () => serverlessCall<{ ok: boolean; required: boolean; all_joined: boolean; channels: any[] }>('checkMembership'),
  createPayment: (input: { purpose: string; stars_amount: number; target_translator_id?: number }) =>
    serverlessCall<{ ok: boolean; invoice_link: string; purpose: string; stars_amount: number }>('createPayment', input),

  // Admin
  adminDashboard: () => serverlessCall<{ ok: boolean; stats: any }>('adminDashboard'),
  adminAnime: (input: Record<string, unknown>) => serverlessCall<{ ok: boolean; [key: string]: any }>('adminAnime', input),
  adminTranslator: (input: Record<string, unknown>) => serverlessCall<{ ok: boolean; [key: string]: any }>('adminTranslator', input),
  adminForms: (input: Record<string, unknown>) => serverlessCall<{ ok: boolean; [key: string]: any }>('adminForms', input),
  adminCollector: (input: Record<string, unknown>) => serverlessCall<{ ok: boolean; [key: string]: any }>('adminCollector', input),
  adminSettings: (input: Record<string, unknown>) => serverlessCall<{ ok: boolean; [key: string]: any }>('adminSettings', input),
  adminMedia: (input: Record<string, unknown>) => serverlessCall<{ ok: boolean; [key: string]: any }>('adminMedia', input),

  // Episode delivery
  deliverEpisode: (input: { episode_id: number; sub_source?: boolean }) =>
    serverlessCall<{ ok: boolean; kind: string; [key: string]: any }>('deliverEpisode', input),
};
