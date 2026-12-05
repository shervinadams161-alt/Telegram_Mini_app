import { useEffect, useState } from 'react';
import { api } from '../../lib/serverlessClient';

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.adminDashboard().then(({ data }) => {
      setStats(data?.stats);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="p-3 space-y-4">
      <h2 className="text-lg font-bold">داشبورد ادمین</h2>
      {loading ? (
        <div className="animate-pulse rounded bg-white/5 h-64"></div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {[
            ['کاربران', stats?.users],
            ['انیمه', stats?.animes],
            ['بخش', stats?.episodes],
            ['رأی', stats?.votes],
            ['فرم در انتظار', stats?.pending_forms],
            ['درخواست در انتظار', stats?.pending_requests],
          ].map(([label, value]) => (
            <div key={label} className="mn-card p-3">
              <div className="text-xs text-hint">{label}</div>
              <div className="text-2xl font-bold">{value}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
