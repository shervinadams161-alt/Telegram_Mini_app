import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../lib/serverlessClient';
import { haptic } from '../lib/telegram';

export default function AnimeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [anime, setAnime] = useState<any>(null);
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAnimeDetail({ id: Number(id) }).then(({ data }) => {
      setAnime(data?.anime);
      setEpisodes(data?.episodes ?? []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  const deliver = (ep: any) => {
    haptic('light');
    api.deliverEpisode({ episode_id: ep.id }).then(({ data }) => {
      if (data?.kind === 'sub_source') {
        window.open(data.url, '_blank');
      } else {
        window.Telegram?.WebApp?.showAlert?.('فایل برای شما 발送 شد (کپی از کانال آرشیو).');
      }
    }).catch((e) => window.Telegram?.WebApp?.showAlert?.(e.message || 'خطا در ارسال'));
  };

  if (loading) return <div className="p-4 text-center animate-pulse rounded bg-white/5 h-96" />;
  if (!anime) return <div className="p-4 text-center">انیمه پیدا نشد.</div>;

  return (
    <div className="p-3 space-y-4">
      <img src={anime.cover_url || 'https://via.placeholder.com/300x450'} alt={anime.title_fa} className="w-full h-64 object-cover rounded-xl mb-2" />
      <h1 className="text-xl font-bold">{anime.title_fa || anime.title_en}</h1>
      <div className="text-hint text-sm">{anime.genres_fa?.join('، ') || ''} · {anime.status || ''}</div>
      <div className="text-sm leading-relaxed">{anime.synopsis_fa || 'توضیحی ثبت نشده است.'}</div>

      <h2 className="text-lg font-bold mt-4">بخش‌ها</h2>
      <div className="space-y-2">
        {episodes.map((ep) => (
          <div key={ep.id} className="flex items-center justify-between p-2 bg-[#17171f] rounded-lg border border-white/5">
            <div>
              <div className="font-medium">{ep.title || `بخش ${ep.ep_number}`}</div>
              <div className="text-xs text-hint">{ep.quality || ''}</div>
            </div>
            <button className="mn-btn text-xs px-3" onClick={() => deliver(ep)}>دریافت</button>
          </div>
        ))}
      </div>

      {anime.sub_sources?.length && (
        <>
          <h2 className="text-lg font-bold mt-4">ساب‌سورس‌ها</h2>
          <div className="space-y-2">
            {anime.sub_sources.map((s: any) => (
              <a key={s.id} href={s.url} target="_blank" rel="noopener" className="mn-btn text-xs px-3 py-1 block text-center border border-white/10 rounded">
                {s.label || 'لینک'}
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
