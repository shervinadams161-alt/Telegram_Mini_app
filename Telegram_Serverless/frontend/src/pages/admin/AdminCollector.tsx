import { useEffect, useState } from 'react';
import { api } from '../../lib/serverlessClient';

export default function AdminCollector() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.adminCollector({ action: 'jobs' }).then(({ data }) => {
      setJobs(data?.jobs ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-4 text-center animate-pulse rounded bg-white/5 h-96" />;
  return (
    <div className="p-3 space-y-4">
      <h2 className="text-lg font-bold">جمع‌آوری کانال</h2>
      <div className="space-y-2">
        {jobs.map((j) => (
          <div key={j.id} className="p-2 bg-[#17171f] rounded border border-white/5">
            <div className="font-medium">{j.mode} · {j.status}</div>
            <div className="text-xs text-hint">فهرست شده: {j.indexed_count} · بدون لینک: {j.missing_link_count}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
