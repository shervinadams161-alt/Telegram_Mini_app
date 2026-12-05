/**
 * MiroNime — shared Persian genre helpers (mirrors cloudflare-worker
 * services/persianGenres.ts so tgcloud can filter/catalog without a round trip).
 */

const DICT = {
  action: 'اکشن',
  adventure: 'ماجراجویی',
  comedy: 'کمدی',
  drama: 'درام',
  fantasy: 'فانتزی',
  romance: 'عاشقانه',
  'sci-fi': 'علمی-تخیلی',
  'slice of life': 'برش از زندگی',
  mystery: 'معمایی',
  horror: 'ترسناک',
  supernatural: 'فراطبیعی',
  sports: 'ورزشی',
  suspense: 'دلهره‌آور',
  ecchi: 'اچی',
  shounen: 'شونن',
  shoujo: 'شوجو',
  seinen: 'سینن',
  josei: 'جوسی',
  kids: 'کودکانه',
  'martial arts': 'هنرهای رزمی',
  mecha: 'مکا',
  isekai: 'ایسکای',
  harem: 'هارم',
  'reverse harem': 'ریورس هارم',
  historical: 'تاریخی',
  samurai: 'سامورایی',
  vampires: 'خون‌آشام',
  school: 'مدرسه‌ای',
  music: 'موسیقی',
  psychological: 'روان‌شناختی',
  survival: 'بقا',
  'super power': 'قدرت‌های ویژه',
  vampire: 'خون‌آشام',
  magic: 'جادو',
  ninja: 'نینجا',
  pirates: 'دزدان دریایی',
  demon: 'شیطان و دیمن',
  cyberpunk: 'سایبرپانک',
  space: 'فضایی',
  time: 'زمانی',
  military: 'نظامی',
  cars: 'ماشینی',
  game: 'بازی',
};

export function translateGenre(en) {
  const key = String(en).trim().toLowerCase().replace(/[_\/]+/g, ' ').replace(/\s+/g, ' ');
  return DICT[key] || en;
}

export function translateGenres(list) {
  const out = [];
  for (const raw of list || []) {
    if (!raw) continue;
    const fa = translateGenre(raw);
    if (!out.includes(fa)) out.push(fa);
  }
  return out;
}

export const PERSIAN_GENRE_PILLS = [
  'اکشن', 'ماجراجویی', 'کمدی', 'درام', 'فانتزی', 'عاشقانه', 'علمی-تخیلی',
  'برش از زندگی', 'معمایی', 'ترسناک', 'فراطبیعی', 'ورزشی', 'دلهره‌آور',
  'غذا و آشپزی', 'ایسکای', 'مکا', 'شونن', 'شوجو', 'سینن', 'جوسى', 'کودکانه',
  'مدرسه‌ای', 'هارم', 'ریورس هارم', 'هنرهای رزمی', 'سامورایی', 'خون‌آشام',
  'تاریخی', 'موسیقی', 'روان‌شناختی', 'بقا', 'قدرت‌های ویژه', 'جادو',
];

export function parseGenresJson(jsonText) {
  try {
    return JSON.parse(jsonText || '[]');
  } catch {
    return [];
  }
}
