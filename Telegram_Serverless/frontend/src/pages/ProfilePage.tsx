import { useEffect, useState } from 'react';
import { api } from '../lib/serverlessClient';

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [watchlist, setWatchlist] = useState<any[]>([]);
  const [votes, setVotes] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getProfile().then(({ data }) => {
      setProfile(data?.profile);
      setWatchlist(data?.watchlist ?? []);
      setVotes(data?.votes);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-4 text-center animate-pulse rounded bg-white/5 h-96" />;
  if (!profile) return <div className="p-4 text-center">پروفایل پیدا نشد.</div>;

  return (
    <div className="p-3 space-y-4">
      <div className="flex items-center gap-3 mb-2">
        {profile.photo_url ? <img src={profile.photo_url} className="w-12 h-12 rounded-full" alt="" /> : <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">👤</div>}
        <div>
          <div className="font-bold">{profile.first_name || ''} {profile.last_name || ''}</div>
          {profile.username && <div className="text-xs text-hint">@{profile.username}</div>}
        </div>
      </div>
      <div className="text-sm text-hint">نقش: {profile.role || 'کاربر'} · {profile.is_vip ? 'VIP' : 'عادی'}</div>

      <div className="bg-[#17171f] p-3 rounded-lg border border-white/5">
        <div className="font-medium mb-2">رأی‌های فصل</div>
        <div className="text-sm">{votes?.used ?? 0} از {votes?.limit ?? 0} استفاده شده</div>
        <div className="text-xs text-hint">{votes?.remaining ?? 0} رأی باقی‌مانده</div>
      </div>

      <div className="bg-[#17171f] p-3 rounded-lg border border-white/5">
        <div className="font-medium mb-2">لینک referring</div>
        <div className="text-xs text-hint mb-1">{profile.referral_link || ''}</div>
      </div>

      <h3 className="text-lg font-bold mt-4">لیستمَن</h3>
      <div className="space-y-2">
        {watchlist.map((w) => (
          <div key={w.anime_id} className="flex items-center justify-between p-2 bg-[#17171f] rounded border border-white/5">
            <div className="font-medium">{w.anime?.title_fa || 'انیمه'}</div>
            <div className="text-sm">{w.status || ''} · بخش {w.progress_ep || 0}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
