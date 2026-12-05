import { useEffect, useState } from 'react';
import { api } from '../../lib/serverlessClient';

export default function AdminForms() {
  const [forms, setForms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.adminForms({ action: 'list' }).then(({ data }) => {
      setForms(data?.forms ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-4 text-center animate-pulse rounded bg-white/5 h-96" />;
  return (
    <div className="p-3 space-y-4">
      <h2 className="text-lg font-bold">ساختفرم‌ها</h2>
      <div className="space-y-2">
        {forms.map((f) => (
          <div key={f.id} className="flex items-center justify-between p-2 bg-[#17171f] rounded border border-white/5">
            <div className="font-medium">{f.title_fa}</div>
            <div className="text-xs text-hint">{f.slug} · {f.fields?.length ?? 0} سوال</div>
          </div>
        ))}
      </div>
    </div>
  );
}
