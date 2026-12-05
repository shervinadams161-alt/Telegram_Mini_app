import { useEffect, useState } from 'react';
import { api } from '../../lib/serverlessClient';

export default function AdminAnime() {
  const [animes, setAnimes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.adminAnime({ action: 'list' }).then(({ data }) => {
      setAnimes(data?.animes ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-4 text-center animate-pulse rounded bg-white/5 h-96" />;
  return (
    <div className="p-3 space-y-4">
      <h2 className="text-lg font-bold">مدیریت انیمه‌ها</h2>
      <div className="space-y-2">
        {animes.map((a) => (
          <div key={a.id} className="flex items-center justify-between p-2 bg-[#17171f] rounded border border-white/5">
            <div>
              <div className="font-medium">{a.title_fa || a.title_en}</div>
              <div className="text-xs text-hint">#{a.mal_id} · {a.status}</div>
            </div>
            <div className="text-xs text-hint">{a.genres_fa?.join('، ') || ''}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
