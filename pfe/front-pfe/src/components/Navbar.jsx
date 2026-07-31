import React, { useContext, useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { useLC, LANGUAGES, CURRENCIES } from "../context/LanguageCurrencyContext";
import { LogOut, UserCircle, LogIn, UserPlus, Globe, Coins, CalendarClock, ChevronDown } from "lucide-react";
import boosterLogo from "../assets/boosterbc.png";
import api from "../api/api";

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const { t, language, setLanguage, currency, setCurrency } = useLC();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (user?.role === "USER") {
      api.get("/reservations/my-reservations")
        .then(res => setPendingCount(res.data.filter(r => r.status === "PENDING").length))
        .catch(() => {});
    } else {
      setPendingCount(0);
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <nav
      className="navbar backdrop-blur-2xl border-b border-white/8 fixed top-0 z-50 px-8 h-20 shadow-[0_2px_24px_rgba(0,0,0,0.3)]"
      style={{ background: 'linear-gradient(180deg, oklch(20% 0.04 265) 0%, oklch(18% 0.03 265) 100%)' }}
    >
      {/* ── Logo ── */}
      <div className="flex-1 flex items-center gap-8">
        <Link to="/" className="flex items-center shrink-0 hover:opacity-80 transition-opacity">
          <img src={boosterLogo} alt="HoteLink" className="h-25 w-auto max-w-52" />
        </Link>
      </div>

      <div className="flex-none flex items-center gap-1.5">

        {/* ── Language & Currency — only for guests and USERs ── */}
        {(!user || user.role === "USER") && (
          <>
            {/* Language Switcher */}
            <div className="dropdown dropdown-end">
              <label
                tabIndex={0}
                className="btn btn-ghost h-12 min-h-12 gap-2 font-semibold text-white/65 hover:text-white hover:bg-white/8 rounded-xl px-4 text-sm"
              >
                <Globe size={22} className="shrink-0" />
                <span className="hidden sm:flex items-center gap-1.5">
                  <span className="text-base">{LANGUAGES.find((l) => l.code === language)?.flag}</span>
                  <span className="uppercase text-[12px] tracking-widest font-bold">{language}</span>
                </span>
                <ChevronDown size={14} className="opacity-40" />
              </label>
              <ul
                tabIndex={0}
                className="mt-2 z-[1] p-2 shadow-2xl dropdown-content bg-white rounded-2xl w-44 border border-base-200/80"
              >
                {LANGUAGES.map((lang) => (
                  <li key={lang.code}>
                    <button
                      onClick={() => setLanguage(lang.code)}
                      className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors
                        ${language === lang.code
                          ? "bg-primary text-primary-content"
                          : "hover:bg-base-100 text-base-content"
                        }`}
                    >
                      <span className="text-base">{lang.flag}</span>
                      <span>{lang.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Currency Switcher */}
            <div className="dropdown dropdown-end">
              <label
                tabIndex={0}
                className="btn btn-ghost h-12 min-h-12 gap-2 font-semibold text-white/65 hover:text-white hover:bg-white/8 rounded-xl px-4 text-sm"
              >
                <Coins size={22} className="shrink-0" />
                <span className="hidden sm:inline text-[12px] font-bold tracking-widest">{currency}</span>
                <ChevronDown size={14} className="opacity-40" />
              </label>
              <ul
                tabIndex={0}
                className="mt-2 z-[1] p-2 shadow-2xl dropdown-content bg-white rounded-2xl w-48 border border-base-200/80"
              >
                {Object.values(CURRENCIES).map((curr) => (
                  <li key={curr.code}>
                    <button
                      onClick={() => setCurrency(curr.code)}
                      className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors
                        ${currency === curr.code
                          ? "bg-primary text-primary-content"
                          : "hover:bg-base-100 text-base-content"
                        }`}
                    >
                      <span className="font-black text-lg w-6 leading-none">{curr.symbol}</span>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold">{curr.code}</span>
                        <span className="text-[10px] opacity-50">{curr.label}</span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Divider */}
            <div className="w-px h-6 bg-white/10 mx-1" />
          </>
        )}

        {/* ── Auth ── */}
        {!user ? (
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="btn btn-ghost h-11 min-h-11 gap-2 font-semibold text-white/65 hover:text-white rounded-xl px-4 text-sm"
            >
              <LogIn size={17} /> {t("nav.login")}
            </Link>
            <Link
              to="/register"
              className="btn btn-primary h-11 min-h-11 gap-2 font-semibold rounded-xl px-5 shadow-lg shadow-primary/25 border-none text-sm"
            >
              <UserPlus size={17} /> {t("nav.register")}
            </Link>
          </div>
        ) : (
          <div className="dropdown dropdown-end ml-1">
            <label tabIndex={0} data-tutorial="navbar-profile" className="btn btn-ghost h-11 min-h-11 px-2 rounded-xl relative flex items-center gap-2.5 hover:bg-white/8">
              <div className="w-9 h-9 rounded-full ring-2 ring-primary/30 ring-offset-1 bg-primary/20 flex items-center justify-center transition-all hover:ring-primary/60 shrink-0">
                <UserCircle size={24} className="text-primary" />
              </div>
              <div className="hidden sm:flex flex-col items-start leading-none">
                <span className="text-sm font-bold text-white truncate max-w-24">{user.name || "User"}</span>
                <span className="text-[10px] text-white/40 uppercase tracking-widest font-semibold">{user.role}</span>
              </div>
              <ChevronDown size={13} className="text-white/40 hidden sm:block" />
              {pendingCount > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-amber-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white shadow-sm">
                  {pendingCount > 9 ? "9+" : pendingCount}
                </span>
              )}
            </label>
            <ul
              tabIndex={0}
              className="mt-2 z-[1] p-2 shadow-2xl menu menu-sm dropdown-content bg-white rounded-2xl w-64 border border-base-200/80"
            >
              <li className="px-3 py-3 border-b border-base-100 mb-1.5">
                <Link to="/profile" className="flex items-center gap-3 p-0 hover:bg-transparent">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <UserCircle size={20} className="text-primary" />
                  </div>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-black text-primary text-sm truncate">{user.name || "User"}</span>
                    <span className="text-[10px] opacity-40 uppercase tracking-widest font-bold">{user.role}</span>
                  </div>
                </Link>
              </li>

              {user.role === "USER" && (
                <li>
                  <Link
                    to="/reservations-historique"
                    className="flex items-center gap-3 py-3 px-3 font-semibold text-base-content text-sm rounded-xl hover:bg-base-100 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <CalendarClock size={15} className="text-primary" />
                    </div>
                    <span>Mes Réservations</span>
                    {pendingCount > 0 && (
                      <span className="ml-auto bg-amber-100 text-amber-700 border border-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full">
                        {pendingCount} en attente
                      </span>
                    )}
                  </Link>
                </li>
              )}

              <li className="mt-1.5 pt-1.5 border-t border-base-100">
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 py-3 px-3 w-full text-error font-bold text-sm rounded-xl hover:bg-error/8 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-error/10 flex items-center justify-center shrink-0">
                    <LogOut size={15} className="text-error" />
                  </div>
                  {t("nav.logout")}
                </button>
              </li>
            </ul>
          </div>
        )}
      </div>
    </nav>
  );
}