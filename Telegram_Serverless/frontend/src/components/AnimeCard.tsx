import { Link } from 'react-router-dom';

interface Props {
  anime: {
    id: number; title_fa?: string; title_en?: string; cover_url?: string;
    genres_fa?: string[]; score?: number; status?: string;
  };
}

export default function AnimeCard({ anime }: Props) {
  return (
    <Link to={`/anime/${anime.id}`} className="mn-card group block aspect-[2/3]">
      <img src={anime.cover_url || 'https://via.placeholder.com/300x450?text='} alt={anime.title_fa || anime.title_en} className="w-full h-full object-cover group-hover:scale-105 transition" />
      <div className="absolute inset-0 bg-black/40 flex items-end p-2">
        <div className="w-full">
          <div className="font-bold text-white text-sm">{anime.title_fa || anime.title_en}</div>
          {anime.genres_fa?.length && (
            <div className="flex gap-1 mt-1">
              {anime.genres_fa.slice(0, 3).map((g) => (
                <span key={g} className="mn-badge">{g}</span>
              ))}
            </div>
          )}
          {anime.score != null && (
            <div className="mt-1 text-xs text-hint">⭐ {anime.score}</div>
          )}
        </div>
      </div>
    </Link>
  );
}
