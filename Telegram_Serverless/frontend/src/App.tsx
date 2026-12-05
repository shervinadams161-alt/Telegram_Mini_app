import { useEffect, useState, useCallback } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { serverlessCall } from './lib/serverlessClient';
import { applyThemeVars, tg, isTelegram } from './lib/telegram';
import Layout from './components/Layout';
import MembershipLock from './components/MembershipLock';
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import AnimeDetailPage from './pages/AnimeDetailPage';
import SeasonalVotePage from './pages/SeasonalVotePage';
import SchedulePage from './pages/SchedulePage';
import TranslatorsPage from './pages/TranslatorsPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboard from './pages/admin/AdminDashboard';
import Toasts from './components/Toasts';
import SplashScreen from './components/SplashScreen';

function Shell() {
  const [me, setMe] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notInTelegram, setNotInTelegram] = useState(false);

  const refresh = useCallback(async () => {
    if (!tg()?.initData) {
      setNotInTelegram(true);
      setLoading(false);
      setError('برای استفاده از میرونیمه، برنامه رو از داخل تلگرام باز کن.');
      return;
    }
    try {
      const data = await serverlessCall<any>('authSync');
      setMe(data?.data?.user ?? null);
      setError(null);
      setNotInTelegram(false);
    } catch (e: any) {
      setError(e?.message || 'اتصال به سرور برقرار نشد.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { applyThemeVars(tg()); }, []);

  const locked = Boolean(me?.gate_required && !me?.is_member);
  if (loading) return <SplashScreen />;
  if (notInTelegram || (!isTelegram() && error)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-8 text-center">
        <div className="text-5xl">📱</div>
        <h1 className="text-lg font-bold">فقط داخل تلگرام باز می‌شه</h1>
        <p className="text-sm leading-6 text-hint">میرونیمه یه مینی‌اپ تلگرامه. برنامه رو از ربات میرونیمه باز کن.</p>
      </div>
    );
  }
  if (error && !me) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-8 text-center">
        <div className="text-5xl">😵</div>
        <h1 className="text-lg font-bold">یه مشکلی پیش اومد</h1>
        <p className="text-sm leading-6">{error}</p>
        <button className="mn-btn" onClick={() => void refresh()}>دوباره امتحان کن</button>
      </div>
    );
  }
  if (locked && me) return <MembershipLock appName="میرونیمه" onRetry={refresh} />;
  return (
    <>
      <Routes>
        <Route element={<Layout />} >
          <Route path="/" element={<HomePage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/anime/:id" element={<AnimeDetailPage />} />
          <Route path="/vote" element={<SeasonalVotePage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/team" element={<TranslatorsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/admin/*" element={me?.role === 'admin' ? <AdminDashboard /> : <Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <Toasts />
    </>
  );
}

export default function App() {
  return <Shell />;
}
