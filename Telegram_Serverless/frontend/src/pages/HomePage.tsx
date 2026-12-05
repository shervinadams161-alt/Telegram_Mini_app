import { useEffect, useState } from 'react';
import { api } from '../lib/serverlessClient';
import AnimeCard from '../components/AnimeCard';
import { haptic } from '../lib/telegram';

export default function HomePage() {
  const [featured, setFeatured] = useState<any[]>([]);
  const [latest, setLatest] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getHome({ limit: 10 }).then(({ data }) => {
      setFeatured(data?.featured ?? []);
      setLatest(data?.latest ?? []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="p-3 space-y-4">
      <h2 className="text-lg font-bold"> 유명ترین‌ها</h2>
      <div className="grid grid-cols-2 gap-3">
        {loading ? (
          <div className="col-span-2 animate-pulse rounded bg-white/5 h-64"></div>
        ) : (
          featured.map((a) => <AnimeCard key={a.id} anime={a} />)
        )}
      </div>
      <h2 className="text-lg font-bold">جدیدترین‌ها</h2>
      <div className="grid grid-cols-2 gap-3">
        {latest.map((a) => <AnimeCard key={a.id} anime={a} />)}
      </div>
      <button className="mn-btn w-full" onClick={() => { haptic('light'); }} >
        نمایش همه در آرشیو
      </button>
    </div>
  );
}
