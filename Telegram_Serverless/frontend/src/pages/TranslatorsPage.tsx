import { useEffect, useState } from 'react';
import { api } from '../lib/serverlessClient';

export default function TranslatorsPage() {
  const [translators, setTranslators] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getTranslators().then(({ data }) => {
      setTranslators(data?.translators ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-4 text-center animate-pulse rounded bg-white/5 h-96" />;
  return (
    <div className="p-3 space-y-4">
      <h2 className="text-lg font-bold">تیم ترجمه‌ی میرونیمه</h2>
      <div className="grid grid-cols-2 gap-3">
        {translators.map((t) => (
          <div key={t.id} className="mn-card p-3">
            <div className="flex items-center gap-2 mb-2">
              {t.avatar_url ? <img src={t.avatar_url} className="w-10 h-10 rounded-full" alt="" /> : <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">✍️</div>}
              <div className="flex-1">
                <div className="font-bold">{t.name}</div>
                <div className="text-xs text-hint">{t.role || 'مترجم'} · {t.tenure || ''}</div>
              </div>
            </div>
            {t.experience && <div className="text-sm text-hint mb-2">{t.experience}</div>}
            <div className="text-xs text-hint">{t.kudos_count ?? 0} ❤️ کідوس</div>
          </div>
        ))}
      </div>
    </div>
  );
}
