import { useState, useContext } from "react";
import SupportChatbot from "../pages/Supportchatbot";
import { AuthContext } from "../context/AuthContext";

export default function FloatingChatbot() {
  const [open, setOpen] = useState(false);
  const { user } = useContext(AuthContext);

  if (user?.role === "ADMIN" || user?.role === "AGENCY") return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes jump {
          0%, 100% { transform: translateY(0); }
          20% { transform: translateY(-12px); }
          40% { transform: translateY(-6px); }
          60% { transform: translateY(-10px); }
          80% { transform: translateY(-3px); }
        }
        @keyframes pulseRing {
          0% { transform: scale(1); opacity: 0.7; }
          70% { transform: scale(2.2); opacity: 0; }
          100% { transform: scale(1); opacity: 0; }
        }
        .chat-btn {
          animation: jump 2.2s ease infinite;
        }
        .chat-btn:hover {
          animation: none;
          transform: scale(1.1);
          transition: transform 0.2s ease;
        }
        .pulse-ring {
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          border: 2px solid oklch(var(--p));
          animation: pulseRing 2.2s ease-out infinite;
        }
      `}</style>

      {/* Chat window */}
      {open && (
        <div className="w-[370px] max-h-[90vh] shadow-2xl rounded-2xl overflow-hidden"
          style={{ animation: "fadeUp 0.2s ease" }}>
          <SupportChatbot />
        </div>
      )}

      {/* Toggle button */}
      <div className="relative" data-tutorial="floating-chatbot">
        {!open && <span className="pulse-ring" />}
        <button
          onClick={() => setOpen((v) => !v)}
          className={`btn btn-primary btn-circle w-14 h-14 shadow-lg text-xl relative ${!open ? "chat-btn" : ""}`}
          aria-label="Toggle support chat"
        >
          {open ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          )}
          {!open && (
            <span className="absolute top-0 right-0 w-3 h-3 bg-success rounded-full border-2 border-base-100" />
          )}
        </button>
      </div>
    </div>
  );
}