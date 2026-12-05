import { useEffect, useState } from 'react';
import { api } from '../../lib/serverlessClient';

export default function AdminTranslator() {
  const [translators, setTranslators] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.adminTranslator({ action: 'list' }).then(({ data }) => {
      setTranslators(data?.translators ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-4 text-center animate-pulse rounded bg-white/5 h-96" />;
  return (
    <div className="p-3 space-y-4">
      <h2 className="text-lg font-bold">مدیریت مترجمین</h2>
      <div className="space-y-2">
        {translators.map((t) => (
          <div key={t.id} className="flex items-center justify-between p-2 bg-[#17171f] rounded border border-white/5">
            <div>
              <div className="font-medium">{t.name}</div>
              <div className="text-xs text-hint">{t.role || 'مترجم'} · ❤️ {t.kudos_count}</div>
            </div>
            <div className="text-sm text-hint">{t.tenure || ''}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
