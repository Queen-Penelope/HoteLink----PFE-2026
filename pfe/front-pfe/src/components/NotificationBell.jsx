import { useContext, useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, X, CheckCheck } from 'lucide-react';
import { NotificationContext } from '../context/NotificationContext';

const TYPE_ICONS = {
  NEW_AGENCY: '🏢',
  NEW_RESERVATION: '📅',
  RESERVATION_STATUS: '✅',
  CONTRACT_STATUS: '📄',
};

const TYPE_COLOR = {
  NEW_AGENCY: 'text-violet-400',
  NEW_RESERVATION: 'text-blue-400',
  RESERVATION_STATUS: 'text-emerald-400',
  CONTRACT_STATUS: 'text-amber-400',
};

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return "à l'instant";
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  return `il y a ${Math.floor(diff / 86400)} j`;
}

export default function NotificationBell({ isActive }) {
  const ctx = useContext(NotificationContext);
  const notifications = ctx?.notifications ?? [];
  const unreadCount = ctx?.unreadCount ?? 0;
  const markRead = ctx?.markRead ?? (() => {});
  const markAllRead = ctx?.markAllRead ?? (() => {});

  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const navigate = useNavigate();

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleNotifClick = (notif) => {
    if (notif.id) markRead(notif.id);
    setOpen(false);
    navigate(notif.link);
  };

  const active = open || isActive;

  return (
    <div ref={panelRef}>
      {/* Nav-item style trigger */}
      <button
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-xl transition-all duration-200 group ${
          active
            ? 'bg-white/15 text-white'
            : 'text-white/45 hover:bg-white/8 hover:text-white/80'
        }`}
      >
        <div className={`transition-transform duration-200 ${active ? '' : 'group-hover:scale-105'}`}>
          <Bell size={18} />
        </div>
        <span className={`text-sm tracking-tight ${active ? 'font-black text-white' : 'font-medium'}`}>
          Notifications
        </span>

        {unreadCount > 0 ? (
          <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-[10px] font-black text-white flex items-center justify-center leading-none">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : (
          active && <div className="ml-auto w-1.5 h-5 rounded-full bg-primary opacity-80" />
        )}
      </button>

      {/* Side panel – slides in to the right of the sidebar */}
      {open && (
        <>
          {/* Invisible backdrop to catch outside clicks */}
          <div className="fixed inset-0 z-[9998]" onClick={() => setOpen(false)} />

          <div
            className="fixed top-0 left-64 h-screen w-80 z-[9999] flex flex-col"
            style={{
              background: 'linear-gradient(180deg, oklch(19% 0.05 265) 0%, oklch(17% 0.04 265) 100%)',
              borderRight: '1px solid rgba(255,255,255,0.07)',
              boxShadow: '8px 0 32px rgba(0,0,0,0.4)',
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-24 pb-4 border-b border-white/8 shrink-0">
              <div>
                <h2 className="text-base font-black text-white tracking-tight">Notifications</h2>
                {unreadCount > 0 && (
                  <p className="text-[11px] text-white/35 mt-0.5">{unreadCount} non lue{unreadCount > 1 ? 's' : ''}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={(e) => { e.stopPropagation(); markAllRead(); }}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/6 hover:bg-white/10 transition-colors text-white/50 hover:text-white/80"
                    title="Tout marquer lu"
                  >
                    <CheckCheck size={13} />
                    <span className="text-[10px] font-bold">Tout lu</span>
                  </button>
                )}
                <button
                  onClick={() => setOpen(false)}
                  className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/8 text-white/40 hover:text-white/70 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {/* Notification list */}
            <div className="flex-1 overflow-y-auto py-2">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 pb-20">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
                    <Bell size={22} className="text-white/20" />
                  </div>
                  <p className="text-white/25 text-sm font-medium">Aucune notification</p>
                </div>
              ) : (
                <div className="space-y-0.5 px-2">
                  {notifications.slice(0, 30).map((notif, i) => (
                    <button
                      key={notif.id ?? i}
                      onClick={() => handleNotifClick(notif)}
                      className={`w-full text-left flex gap-3 px-3 py-3 rounded-xl transition-all duration-150 hover:bg-white/6 group ${
                        !notif.read ? 'bg-white/4' : ''
                      }`}
                    >
                      {/* Icon bubble */}
                      <div className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-base bg-white/6 ${TYPE_COLOR[notif.type] ?? 'text-white/40'}`}>
                        {TYPE_ICONS[notif.type] ?? '🔔'}
                      </div>

                      <div className="flex-1 min-w-0 pt-0.5">
                        <p className={`text-[13px] leading-tight ${!notif.read ? 'font-bold text-white' : 'text-white/60 font-medium'}`}>
                          {notif.title}
                        </p>
                        <p className="text-[11px] text-white/35 mt-1 line-clamp-2 leading-snug">
                          {notif.body}
                        </p>
                        <p className="text-[10px] text-white/20 mt-1.5 font-medium">
                          {timeAgo(notif.createdAt)}
                        </p>
                      </div>

                      {!notif.read && (
                        <div className="w-2 h-2 rounded-full bg-red-400 shrink-0 mt-2" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
