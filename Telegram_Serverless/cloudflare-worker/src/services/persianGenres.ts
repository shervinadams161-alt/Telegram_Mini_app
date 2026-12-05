/**
 * MiroNime Cloudflare Worker — Persian genre mapping (~75+ MAL Genre/Theme/Demographic
 * → accurate Persian otaku labels). Synced with tgcloud/lib/genres.js.
 */

export interface GenreMatch {
  en: string;
  fa: string;
  kind: 'genre' | 'theme' | 'demographic' | 'unknown';
}

const DICT: Record<string, { fa: string; kind: GenreMatch['kind'] }> = {
  // Genres
  action: { fa: 'اکشن', kind: 'genre' },
  adventure: { fa: 'ماجراجویی', kind: 'genre' },
  'avant garde': { fa: 'آوانگارد', kind: 'genre' },
  'award winning': { fa: 'برنده‌ی جایزه', kind: 'genre' },
  'boys love': { fa: 'بویز لاو (BL)', kind: 'genre' },
  comedy: { fa: 'کمدی', kind: 'genre' },
  drama: { fa: 'درام', kind: 'genre' },
  fantasy: { fa: 'فانتزی', kind: 'genre' },
  'girls love': { fa: 'گرلز لاو (GL)', kind: 'genre' },
  gourmet: { fa: 'غذا و آشپزی', kind: 'genre' },
  horror: { fa: 'ترسناک', kind: 'genre' },
  mystery: { fa: 'معمایی', kind: 'genre' },
  romance: { fa: 'عاشقانه', kind: 'genre' },
  'sci-fi': { fa: 'علمی-تخیلی', kind: 'genre' },
  'slice of life': { fa: 'برش از زندگی', kind: 'genre' },
  sports: { fa: 'ورزشی', kind: 'genre' },
  supernatural: { fa: 'فراطبیعی', kind: 'genre' },
  suspense: { fa: 'دلهره‌آور', kind: 'genre' },
  ecchi: { fa: 'اچی', kind: 'genre' },
  erotica: { fa: 'اروتیک', kind: 'genre' },
  hentai: { fa: 'هنتای', kind: 'genre' },
  // Demographics
  shounen: { fa: 'شونن', kind: 'demographic' },
  shoujo: { fa: 'شوجو', kind: 'demographic' },
  seinen: { fa: 'سینن', kind: 'demographic' },
  josei: { fa: 'جوسی', kind: 'demographic' },
  kids: { fa: 'کودکانه', kind: 'demographic' },
  // Themes
  'martial arts': { fa: 'هنرهای رزمی', kind: 'theme' },
  military: { fa: 'نظامی', kind: 'theme' },
  music: { fa: 'موسیقی', kind: 'theme' },
  mecha: { fa: 'مکا', kind: 'theme' },
  'space opera': { fa: 'اپرای فضایی', kind: 'theme' },
  'time travel': { fa: 'سفر در زمان', kind: 'theme' },
  school: { fa: 'مدرسه‌ای', kind: 'theme' },
  isekai: { fa: 'ایسکای', kind: 'theme' },
  'reverse harem': { fa: 'ریورس هارم', kind: 'theme' },
  harem: { fa: 'هارم', kind: 'theme' },
  historical: { fa: 'تاریخی', kind: 'theme' },
  vampires: { fa: 'خون‌آشام', kind: 'theme' },
  samurai: { fa: 'سامورایی', kind: 'theme' },
  'video game': { fa: 'دنیای بازی', kind: 'theme' },
  cybersecurity: { fa: 'سایبری', kind: 'theme' },
  psychological: { fa: 'روان‌شناختی', kind: 'theme' },
  survival: { fa: 'بقا', kind: 'theme' },
  'super power': { fa: 'قدرت‌های ویژه', kind: 'theme' },
  magic: { fa: 'جادو', kind: 'theme' },
  ninja: { fa: 'نینجا', kind: 'theme' },
  pirates: { fa: 'دزدان دریایی', kind: 'theme' },
  demon: { fa: 'شیطان و دیمن', kind: 'theme' },
  cyberpunk: { fa: 'سایبرپانک', kind: 'theme' },
  apocalypse: { fa: 'آخرالزمان', kind: 'theme' },
  tragedy: { fa: 'تراژدی', kind: 'theme' },
  friendship: { fa: 'دوستی', kind: 'theme' },
  'post-apocalyptic': { fa: 'پس از آخرالزمان', kind: 'theme' },
  'time skip': { fa: 'پرش زمانی', kind: 'theme' },
  reincarnation: { fa: 'تولد مجدد', kind: 'theme' },
  'idols (female)': { fa: 'آیدل (دخترانه)', kind: 'theme' },
  'idols (male)': { fa: 'آیدل (پسرانه)', kind: 'theme' },
};

const norm = (s: string) => s.trim().toLowerCase().replace(/[_/]+/g, ' ').replace(/\s+/g, ' ');

export function translateGenre(en: string): GenreMatch {
  const key = norm(en);
  const hit = DICT[key];
  if (hit) return { en, fa: hit.fa, kind: hit.kind };
  if (key.includes('sci') && key.includes('fi')) return { en, fa: 'علمی-تخیلی', kind: 'genre' };
  if (key.includes('slice') && key.includes('life')) return { en, fa: 'برش از زندگی', kind: 'genre' };
  if (key.includes('martial')) return { en, fa: 'هنرهای رزمی', kind: 'theme' };
  if (key.includes('idol')) return { en, fa: 'آیدل', kind: 'theme' };
  if (key.includes('sport')) return { en, fa: 'ورزشی', kind: 'genre' };
  return { en, fa: en, kind: 'unknown' };
}

export function translateGenres(list: { name?: string | null }[]): string[] {
  const out: string[] = [];
  for (const raw of list) {
    if (!raw?.name) continue;
    const fa = translateGenre(raw.name).fa;
    if (!out.includes(fa)) out.push(fa);
  }
  return out;
}

export const PERSIAN_GENRE_PILLS: string[] = [
  'اکشن', 'ماجراجویی', 'کمدی', 'درام', 'فانتزی', 'عاشقانه', 'علمی-تخیلی',
  'برش از زندگی', 'معمایی', 'ترسناک', 'فراطبیعی', 'ورزشی', 'دلهره‌آور',
  'غذا و آشپزی', 'آوانگارد', 'برنده‌ی جایزه', 'ایسکای', 'مکا', 'شونن',
  'شوجو', 'سینن', 'جوسی', 'کودکانه', 'مدرسه‌ای', 'هارم', 'ریورس هارم',
  'هنرهای رزمی', 'سامورایی', 'خون‌آشام', 'تاریخی', 'موسیقی', 'روان‌شناختی',
  'بقا', 'قدرت‌های ویژه', 'جادو', 'نینجا', 'دزدان دریایی', 'شیطان و دیمن',
  'سایبرپانک', 'آخرالزمان', 'تراژدی', 'دوستی',
];
