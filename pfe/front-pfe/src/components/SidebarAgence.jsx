import { useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useLC } from '../context/LanguageCurrencyContext';
import { NotificationContext } from '../context/NotificationContext';
import {
  LayoutDashboard,
  Hotel,
  Archive,
  BookOpenCheck,
  LifeBuoy,
  FileText,
  ScrollText,
} from 'lucide-react';
import NotificationBell from './NotificationBell';

export default function SidebarAgence() {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const { t } = useLC();
  const { unreadByType, markReadByTypes } = useContext(NotificationContext) ?? {};

  if (user?.role !== 'AGENCY') return null;

  const menuItems = [
    { name: t('agency.dashboard'),    path: '/agency/dashboard',   icon: <LayoutDashboard size={18} />, tutorialId: 'sidebar-dashboard' },
    { name: t('agency.hotels'),       path: '/agency/hotels',       icon: <Hotel size={18} />,           tutorialId: 'sidebar-hotels' },
    { name: t('agency.reservations'), path: '/agency/reservations', icon: <BookOpenCheck size={18} />,   tutorialId: 'sidebar-reservations', notifTypes: ['NEW_RESERVATION', 'RESERVATION_STATUS'] },
    { name: t('agency.contract'),     path: '/agency/contract',     icon: <FileText size={18} />,        tutorialId: 'sidebar-contract',      notifTypes: ['CONTRACT_STATUS'] },
    { name: t('agency.reports'),      path: '/agency/reports',      icon: <ScrollText size={18} />,      tutorialId: 'sidebar-reports' },
    { name: t('agency.archive'),      path: '/agency/archive',      icon: <Archive size={18} />,         tutorialId: 'sidebar-archive' },
    { name: t('agency.support'),      path: '/agency/support',      icon: <LifeBuoy size={18} />,        tutorialId: 'sidebar-support' },
  ];

  return (
    <div className="w-64 h-screen fixed left-0 top-0 pt-24 flex flex-col z-40"
      style={{ background: 'linear-gradient(180deg, oklch(20% 0.04 265) 0%, oklch(18% 0.03 265) 100%)' }}>

      <div className="px-4 mb-4">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/25 px-4">
          Agency Panel
        </p>
      </div>

      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          const hasUnread = item.notifTypes?.some((t) => (unreadByType?.[t] ?? 0) > 0) ?? false;
          const unreadTotal = item.notifTypes?.reduce((s, t) => s + (unreadByType?.[t] ?? 0), 0) ?? 0;
          return (
            <Link
              key={item.path}
              to={item.path}
              data-tutorial={item.tutorialId}
              onClick={() => hasUnread && markReadByTypes?.(item.notifTypes)}
              className={`flex items-center gap-3 py-2.5 px-4 rounded-xl transition-all duration-200 group ${
                isActive
                  ? 'bg-white/15 text-white'
                  : 'text-white/45 hover:bg-white/8 hover:text-white/80'
              }`}
            >
              <div className="relative">
                <div className={`transition-transform duration-200 ${isActive ? '' : 'group-hover:scale-105'}`}
                  style={isActive ? { filter: 'brightness(1.8) saturate(1.5)' } : {}}>
                  {item.icon}
                </div>
                {hasUnread && !isActive && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500 ring-2 ring-[oklch(20%_0.04_265)]" />
                )}
              </div>
              <span className={`text-sm tracking-tight ${isActive ? 'font-black text-white' : 'font-medium'}`}>
                {item.name}
              </span>
              {hasUnread && !isActive ? (
                <span className="ml-auto min-w-4.5 h-4.5 px-1 rounded-full bg-red-500 text-[10px] font-black text-white flex items-center justify-center leading-none">
                  {unreadTotal > 99 ? '99+' : unreadTotal}
                </span>
              ) : isActive ? (
                <div className="ml-auto w-1.5 h-5 rounded-full bg-primary opacity-80" />
              ) : null}
            </Link>
          );
        })}

       
      </nav>

      <div className="p-4 mt-auto border-t border-white/8">
        <div className="bg-white/6 px-4 py-3 rounded-2xl flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="text-[10px] font-black uppercase text-white/30 tracking-widest">Agency Online</span>
        </div>
      </div>
    </div>
  );
}