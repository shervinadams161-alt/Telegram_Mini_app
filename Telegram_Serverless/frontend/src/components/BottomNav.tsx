import { Link } from 'react-router-dom';
import { haptic } from '../lib/telegram';

const items = [
  { path: '/', label: 'خانه', icon: '🏠' },
  { path: '/catalog', label: 'آرشیو', icon: '🎞️' },
  { path: '/vote', label: 'رأی فصل', icon: '🗳️' },
  { path: '/schedule', label: 'برنامه', icon: '📅' },
  { path: '/team', label: 'مترجمین', icon: '✍️' },
  { path: '/profile', label: 'پروفایل', icon: '👤' },
];

export default function BottomNav({ current, onBack, showBack }: { current: string; onBack: () => void; showBack: boolean }) {
  return (
    <div className="sticky top-0 z-50 border-t border-white/5 bg-[#0f0f13]/80 backdrop-blur pb-4">
      {showBack && (
        <button className="mn-btn px-3 py-1 text-xs mr-2" onClick={() => { haptic('light'); onBack(); }}>
          ↩ بازگشت
        </button>
      )}
      <div className="flex justify-center gap-2 pt-1">
        {items.map((it) => (
          <Link key={it.path} to={it.path} className={`flex flex-col items-center gap-1 px-3 py-2 rounded-md min-w-[64px] ${current === it.path ? 'bg-white/5 text-[#8b7bff]' : 'text-hint'}`}>
            <span className="text-xl">{it.icon}</span>
            <span className="text-xs font-medium">{it.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
