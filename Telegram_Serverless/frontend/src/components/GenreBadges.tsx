interface Props {
  genres: string[];
  onSelect?: (g: string) => void;
  selected?: string;
}

export default function GenreBadges({ genres, onSelect, selected }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {genres.map((g) => (
        <button
          key={g}
          onClick={() => onSelect?.(g)}
          className={`mn-badge ${selected === g ? 'bg-[#8b7bff]/20 border-[#8b7bff]' : ''}`}
        >
          {g}
        </button>
      ))}
    </div>
  );
}
