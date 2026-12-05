/**
 * MiroNime Cloudflare Worker — shared data models.
 */

export interface SeasonalCard {
  mal_id: number;
  title: string;
  title_jp?: string | null;
  image: string | null;
  synopsis: string | null;
  type: string | null;
  episodes: number | null;
  score: number | null;
  season: string | null;
  year: number | null;
  status: string | null;
  broadcast: string | null;
  genres_fa: string[];
  genres_en: string[];
}

export interface TranslateResult {
  text: string;
  source: string;
  cached: boolean;
}
