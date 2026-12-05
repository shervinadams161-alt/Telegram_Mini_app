import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import BottomNav from './BottomNav';

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const isRoot = ['/', '/catalog', '/vote', '/schedule', '/team', '/profile'].includes(location.pathname);

  return (
    <div className="flex min-h-screen flex-col">
      <Outlet />
      <BottomNav current={location.pathname} onBack={() => navigate(-1)} showBack={!isRoot} />
    </div>
  );
}
