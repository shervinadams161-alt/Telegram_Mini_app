import { useEffect, useState } from 'react';
import { api } from '../../lib/serverlessClient';

export default function AdminSettings() {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.adminSettings({}).then(({ data }) => {
      setSettings(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-4 text-center animate-pulse rounded bg-white/5 h-96" />;
  return (
    <div className="p-3 space-y-4">
      <h2 className="text-lg font-bold">تنظیمات برنامه</h2>
      <div className="bg-[#17171f] p-3 rounded border border-white/5">
        {settings && Object.entries(settings).map(([k, v]) => (
          <div key={k} className="flex justify-between text-sm border-b border-white/5 pb-1 last:border-0">
            <span className="text-hint">{k}</span>
            <span>{String(v)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
