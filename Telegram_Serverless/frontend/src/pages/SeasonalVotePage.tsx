import { useEffect, useState } from 'react';
import { api } from '../lib/serverlessClient';
import { haptic } from '../lib/telegram';

export default function SeasonalVotePage() {
  const [items, setItems] = useState<any[]>([]);
  const [seasonKey, setSeasonKey] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getSeasonal({ limit: 30 }).then(({ data }) => {
      setItems(data?.items ?? []);
      setSeasonKey(data?.season_key || '');
      setLoading(false);
    });
  }, []);

  const vote = async (malId: number) => {
    haptic('light');
    const res = await api.submitVote({ mal_id: malId, season_key: seasonKey });
    if (res.data?.ok) {
      setItems(items.map((i) => i.mal_id === malId ? { ...i, voted: true, votes: (i.votes || 0) + 1 } : i));
    } else {
      window.Telegram?.WebApp?.showAlert?.(res.data?.message || 'ثبت رأی مشکلی داشت.');
    }
  };

  if (loading) return <div className="p-4 text-center animate-pulse rounded bg-white/5 h-96" />;
  return (
    <div className="p-3 space-y-4">
      <h2 className="text-lg font-bold">رأی به ترجمه‌ی فصل ({seasonKey})</h2>
      <div className="space-y-2">
        {items.map((it) => (
          <div key={it.mal_id} className="flex items-center justify-between p-2 bg-[#17171f] rounded-lg border border-white/5">
            <div>
              <div className="font-medium">{it.title}</div>
              <div className="text-xs text-hint">{it.genres_fa?.join('، ') || ''}</div>
            </div>
            <div className="text-right">
              <div className="text-sm font-bold">{it.votes ?? 0} رأی</div>
              <button className="mn-btn text-xs px-3" onClick={() => vote(it.mal_id)} disabled={it.voted}>
                {it.voted ? 'رای شده' : 'رای'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
