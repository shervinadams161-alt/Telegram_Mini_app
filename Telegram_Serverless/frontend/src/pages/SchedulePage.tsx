import { useEffect, useState } from 'react';
import { api } from '../lib/serverlessClient';

const DAYS = ['شنبه','یک‌شنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنج‌شنبه','جمعه'];

export default function SchedulePage() {
  const [items, setItems] = useState<any[]>([]);
  const [dayIndex, setDayIndex] = useState<number>(new Date().getDay());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getSchedule({ day_index: dayIndex }).then(({ data }) => {
      setItems(data?.items ?? []);
      setLoading(false);
    });
  }, [dayIndex]);

  return (
    <div className="p-3 space-y-4">
      <h2 className="text-lg font-bold">برنامه نمایش هفتگی (سهران)</h2>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {DAYS.map((d, i) => (
          <button key={i} onClick={() => setDayIndex(i)} className={`mn-badge ${dayIndex === i ? 'bg-[#8b7bff]/20 border-[#8b7bff]' : ''}`}>
            {d}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {loading ? (
          <div className="animate-pulse rounded bg-white/5 h-40"></div>
        ) : (
          items.map((it) => (
            <div key={it.mal_id} className="flex items-center justify-between p-2 bg-[#17171f] rounded-lg border border-white/5">
              <div>
                <div className="font-medium">{it.title_fa || it.title}</div>
                <div className="text-xs text-hint">{it.broadcast || ''} · ⭐ {it.score}</div>
              </div>
              <div className="text-hint">{it.genres_fa?.join('، ') || ''}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
