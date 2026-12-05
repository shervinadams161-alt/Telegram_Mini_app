import { useEffect, useState } from 'react';
import { api } from '../lib/serverlessClient';
import AnimeCard from '../components/AnimeCard';

export default function CatalogPage() {
  const [animes, setAnimes] = useState<any[]>([]);
  const [genres, setGenres] = useState<any[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getGenres().then(({ data }) => setGenres(data?.genres ?? []));
    load();
  }, [selected]);

  const load = () => {
    api.getAnimes({ search: '', genres: selected ? [selected] : [], limit: 30 }).then(({ data }) => {
      setAnimes(data?.animes ?? []);
      setLoading(false);
    });
  };

  return (
    <div className="p-3 space-y-4">
      <h2 className="text-lg font-bold">آرشیو انیمه‌ها</h2>
      <div className="flex gap-2 overflow-x-auto pb-2">
        <button onClick={() => setSelected('')} className={`mn-badge ${!selected ? 'bg-[#8b7bff]/20 border-[#8b7bff]' : ''}`}>همه</button>
        {genres.map((g) => (
          <button key={g.fa || g} onClick={() => setSelected(g.fa || g)} className={`mn-badge ${selected === g.fa || selected === g ? 'bg-[#8b7bff]/20 border-[#8b7bff]' : ''}`}>
            {g.fa || g}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {loading ? (
          <div className="col-span-2 animate-pulse rounded bg-white/5 h-64"></div>
        ) : (
          animes.map((a) => <AnimeCard key={a.id} anime={a} />)
        )}
      </div>
    </div>
  );
}
