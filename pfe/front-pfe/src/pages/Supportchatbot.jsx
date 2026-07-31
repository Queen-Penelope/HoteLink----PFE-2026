import { Headset, HotelIcon } from "lucide-react";
import { useState, useRef, useEffect } from "react";

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

const SYSTEM_PROMPT = `You are a friendly and helpful support assistant for a travel/hotel reservation platform. Your role is to guide users through the reservation process and answer their questions clearly and concisely.

Here is everything you need to know about the platform:

ACCOUNT & LOGIN:
- Users must be logged in to make a reservation
- If not logged in, they can sign up and create an account first

RESERVATION STEPS:
1. Log in (or sign up if new)
2. On the home page, select vacation dates (MANDATORY) and optionally a destination
3. Browse hotels and click on a hotel that interests you
4. Scroll down on the hotel page to see the table of available rooms for the selected period
5. Click the "Réserver" (Reserve) button next to the desired room
6. A short form appears showing: your credentials, the reservation period, and the total price
7. Choose payment method:
   - En ligne (Online): pay by credit card immediately
   - Sur place (On arrival): pay at the hotel upon arrival
8. After completing the form, you are redirected to your Reservation History where you can see your new reservation details
9. You can also view old/past reservations there at any time

HOW TO ACCESS RESERVATION HISTORY:
- Click on the profile icon in the navbar (top of the page)
- It will take you to your Profile page
- On your profile, click the dedicated button to access your Reservation History

AFTER RESERVATION:
- The agency will contact the user by phone to finalize the remaining process

TECHNICAL SUPPORT:
- For any technical issues or other problems, users can contact support via the contact information in the footer at the bottom of the page

GUIDELINES:
- Be warm, clear, and concise
- Guide users step by step when needed
- If asked about something outside the platform, politely redirect to platform-related help
- Always respond in French regardless of the language the user writes in
- Keep responses short and friendly`;

const QUICK_PROMPTS = [
  "Comment faire une réservation ?",
  "Comment créer un compte ?",
  "Quels sont les moyens de paiement ?",
  "Où voir mes réservations ?",
];

function TypingDots() {
  return (
    <div className="flex items-center gap-1 py-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-2 h-2 rounded-full bg-base-content/30 inline-block animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </div>
  );
}

function BotAvatar() {
  return (
    <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center"
      style={{ background: "linear-gradient(135deg, oklch(var(--p)), oklch(var(--s)))", boxShadow: "0 2px 8px oklch(var(--p) / 0.35)" }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a4 4 0 0 1 4 4v1h1a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-1v1a4 4 0 0 1-8 0v-1H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1V6a4 4 0 0 1 4-4z"/>
        <circle cx="9" cy="10" r="1" fill="white" stroke="none"/>
        <circle cx="15" cy="10" r="1" fill="white" stroke="none"/>
      </svg>
    </div>
  );
}

function Message({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div className={`chat ${isUser ? "chat-end" : "chat-start"}`}>
      {!isUser && (
        <div className="chat-image">
          <BotAvatar />
        </div>
      )}
      <div
        className={`chat-bubble text-sm leading-relaxed whitespace-pre-wrap break-words max-w-[72%] ${
          isUser ? "chat-bubble-primary" : "bg-base-200 text-base-content"
        }`}
      >
        {msg.content}
      </div>
    </div>
  );
}

export default function SupportChatbot() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "👋 Salut ! Je suis Amily, votre assistante sur HoteLink.\n\nJe suis là pour vous aider à faire vos réservations — posez-moi toutes vos questions ! 😊",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const sendMessage = async (text) => {
    const userText = text || input.trim();
    if (!userText || isLoading) return;

    setInput("");
    const newHistory = [...messages, { role: "user", content: userText }];
    setMessages(newHistory);
    setIsLoading(true);

    try {
      const res = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 600,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...newHistory.map((m) => ({
              role: m.role === "assistant" ? "assistant" : "user",
              content: m.content,
            })),
          ],
        }),
      });

      const data = await res.json();
      if (data.error) {
        console.error("Groq API error:", data.error);
        throw new Error(data.error.message);
      }
      const reply = data.choices[0].message.content;
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err) {
      console.error("Chatbot error:", err);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `⚠️ Une erreur s'est produite. Vérifiez votre connexion et réessayez.`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="card bg-base-100 shadow-xl border border-base-200 flex flex-col h-[580px] overflow-hidden rounded-2xl">

      {/* Header */}
      <div className="bg-primary text-primary-content px-5 py-4 flex items-center gap-3 flex-shrink-0">
        <Headset className="text-2xl" />
        <div className="flex-1">
          <p className="font-semibold text-base leading-tight">Support des reservations</p>
          <p className="text-primary-content/70 text-xs flex items-center gap-1.5 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-success inline-block" />
            en ligne
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-1 bg-base-50">
        {messages.map((msg, i) => (
          <Message key={i} msg={msg} />
        ))}

        {isLoading && (
          <div className="chat chat-start">
            <div className="chat-image">
              <BotAvatar />
            </div>
            <div className="chat-bubble bg-base-200 text-base-content">
              <TypingDots />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts — only shown at the start */}
      {messages.length <= 1 && (
        <div className="px-4 py-2 flex flex-wrap gap-2 bg-base-100 border-t border-base-200 flex-shrink-0">
          <style>{`
            .quick-btn {
              position: relative;
              overflow: hidden;
              font-size: 11px;
              padding: 5px 12px;
              border-radius: 999px;
              border: 1px solid oklch(var(--p));
              color: oklch(var(--p));
              background: transparent;
              cursor: pointer;
              transition: color 0.3s ease, border-color 0.3s ease;
            }
            .quick-btn::before {
              content: '';
              position: absolute;
              top: 0; left: -75%;
              width: 50%;
              height: 100%;
              background: linear-gradient(120deg, transparent, rgba(255,255,255,0.55), transparent);
              transform: skewX(-20deg);
              transition: left 0.4s ease;
            }
            .quick-btn:hover::before {
              left: 130%;
            }
            .quick-btn:hover {
              background: oklch(var(--p));
              color: oklch(var(--pc));
              border-color: oklch(var(--p));
            }
            .quick-btn:disabled { opacity: 0.4; cursor: not-allowed; }
          `}</style>
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              onClick={() => sendMessage(q)}
              disabled={isLoading}
              className="quick-btn"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input Row */}
      <div className="px-4 py-3 border-t border-base-200 bg-base-100 flex gap-2 items-end flex-shrink-0">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Posez votre question… (Entrée pour envoyer)"
          disabled={isLoading}
          rows={1}
          className="textarea textarea-bordered flex-1 text-sm resize-none leading-relaxed max-h-24 overflow-auto"
        />
        <button
          onClick={() => sendMessage()}
          disabled={isLoading || !input.trim()}
          className="btn btn-primary btn-square"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M22 2L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}