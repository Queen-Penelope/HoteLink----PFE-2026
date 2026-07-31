import React, { useState, useRef, useEffect } from 'react'
import SidebarAgence from '../components/SidebarAgence'
import Navbar from '../components/Navbar'
import {
  LifeBuoy,
  Send,
  Bot,
  User,
  Sparkles,
  Hotel,
  BedDouble,
  BookOpenCheck,
  Archive,
  BarChart3,
  Headphones,
  X,
  ChevronRight,
} from 'lucide-react'

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY_AGENCY

const SYSTEM_PROMPT = `Tu es un assistant support expert dédié à l'espace agence d'une plateforme hôtelière. Tu réponds UNIQUEMENT aux questions concernant les fonctionnalités de l'espace agence. Si une question est hors sujet, redirige poliment l'utilisateur.

Fonctionnalités que tu couvres :

1. Gestion des hôtels : Ajouter, modifier, consulter et archiver des hôtels. Gérer images, adresse, équipements, services et caractéristiques générales.

2. Gestion des chambres : Gérer les chambres par hôtel — types, capacités, prix, équipements et disponibilités.

3. Gestion des réservations : Consulter toutes les réservations, suivre infos clients, dates, statut des paiements et statut global.

4. Archivage : Archiver hôtels ou données inactives sans suppression définitive.

5. Statistiques et performances : Tableau de bord avec nombre de réservations, performances des hôtels, évolution commerciale.

6. Support : Contacter l'administration, signaler des problèmes techniques, demander une assistance.

Réponds en français, de manière professionnelle, claire et concise. Utilise des listes ou étapes numérotées quand c'est utile.`

const QUICK_TOPICS = [
  { icon: <Hotel size={16} />, label: 'Ajouter un hôtel', color: 'text-indigo-500 bg-indigo-500/10', q: 'Comment ajouter un nouvel hôtel dans mon espace agence ?' },
  { icon: <BedDouble size={16} />, label: 'Gérer les chambres', color: 'text-pink-500 bg-pink-500/10', q: 'Comment gérer les chambres de mes hôtels ?' },
  { icon: <BookOpenCheck size={16} />, label: 'Réservations', color: 'text-emerald-500 bg-emerald-500/10', q: 'Comment consulter et suivre les réservations de mes hôtels ?' },
  { icon: <Archive size={16} />, label: 'Archivage', color: 'text-amber-500 bg-amber-500/10', q: "Comment archiver un hôtel sans le supprimer définitivement ?" },
  { icon: <BarChart3 size={16} />, label: 'Statistiques', color: 'text-violet-500 bg-violet-500/10', q: 'Quelles statistiques puis-je consulter sur le tableau de bord ?' },
  { icon: <Headphones size={16} />, label: 'Contacter admin', color: 'text-teal-500 bg-teal-500/10', q: "Comment contacter l'administration de la plateforme ?" },
]

function TypingIndicator() {
  return (
    <div className="flex items-end gap-3">
      <div className="w-8 h-8 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
        <Bot size={16} />
      </div>
      <div className="bg-base-100 border border-base-300 rounded-3xl rounded-bl-lg px-5 py-4 shadow-sm">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce"
              style={{ animationDelay: `${i * 0.18}s`, animationDuration: '0.9s' }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function ChatBubble({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex items-end gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div
        className={`w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 ${isUser ? 'bg-primary text-primary-content' : 'bg-primary/10 text-primary'
          }`}
      >
        {isUser ? <User size={15} /> : <Bot size={15} />}
      </div>
      <div
        className={`max-w-[72%] px-5 py-3.5 text-sm leading-relaxed shadow-sm ${isUser
            ? 'bg-primary text-primary-content rounded-3xl rounded-br-lg'
            : 'bg-base-100 border border-base-300 rounded-3xl rounded-bl-lg text-base-content'
          }`}
        style={{ whiteSpace: 'pre-wrap' }}
      >
        {msg.content}
      </div>
    </div>
  )
}

function Overlay({ onClose, children }) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-base-100 w-full relative overflow-hidden"
        style={{ maxWidth: 720, borderRadius: 32, padding: '36px', maxHeight: '88vh', display: 'flex', flexDirection: 'column' }}
      >
        <button
          onClick={onClose}
          className="btn btn-sm btn-circle btn-ghost absolute"
          style={{ top: 16, right: 16 }}
        >
          <X size={15} />
        </button>
        {children}
      </div>
    </div>
  )
}

function SupportAgence() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        "Bonjour ! Je suis votre assistant dédié à l'espace agence. Posez-moi vos questions sur la gestion des hôtels, chambres, réservations, statistiques ou toute autre fonctionnalité.",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [overlay, setOverlay] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const send = async (text) => {
    const msg = text.trim()
    if (!msg || loading) return

    const next = [...messages, { role: 'user', content: msg }]
    setMessages(next)
    setInput('')
    setLoading(true)

    try {
      if (!GROQ_API_KEY) {
        throw new Error('Clé API manquante : VITE_GROQ_API_KEY_AGENCY non définie dans .env')
      }

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant', messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...next.map((m) => ({ role: m.role, content: m.content })),
          ],
          temperature: 0.65,
          max_tokens: 700,
        }),
      })

      const data = await res.json()

      if (!res.ok) throw new Error(data?.error?.message ?? `Erreur HTTP ${res.status}`)

      const reply = data.choices?.[0]?.message?.content
      if (!reply) throw new Error("Réponse vide reçue de l'API.")

      setMessages((prev) => [...prev, { role: 'assistant', content: reply }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `⚠️ Erreur : ${err.message}` },
      ])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send(input)
    }
  }

  const clearChat = () => {
    setMessages([
      {
        role: 'assistant',
        content:
          "Bonjour ! Je suis votre assistant dédié à l'espace agence. Posez-moi vos questions sur la gestion des hôtels, chambres, réservations, statistiques ou toute autre fonctionnalité.",
      },
    ])
  }

  return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <SidebarAgence />

        <div className="flex-1 ml-64 p-10">
          <div className="max-w-6xl mx-auto pb-24 space-y-6">

            {/* HEADER */}
            <div className="flex items-end justify-between">
              <div>
                <h1 className="text-5xl font-black uppercase tracking-tighter italic">
                  Support <span className="text-primary">Agence</span>
                </h1>
                <p className="text-sm opacity-40 mt-1">
                  Assistant intelligent · Espace agence
                </p>
              </div>

             
            </div>

            {/* ROW 2: Quick topics + Chat */}
            <div className="grid gap-5" style={{ gridTemplateColumns: '260px 1fr' }}>

              {/* Quick topics */}
              <div className="bg-base-100 rounded-3xl p-5 border border-base-300 shadow-sm flex flex-col gap-1 h-fit">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-30 px-2 mb-2">
                  Questions rapides
                </p>

                {QUICK_TOPICS.map((t) => (
                  <button
                    key={t.label}
                    onClick={() => send(t.q)}
                    disabled={loading}
                    className="flex items-center gap-3 w-full p-3 rounded-2xl hover:bg-base-200 transition-all group text-left disabled:opacity-40"
                  >
                    <span className={`p-2 rounded-xl ${t.color}`}>{t.icon}</span>
                    <span className="text-sm font-semibold opacity-70 group-hover:opacity-100 flex-1">
                      {t.label}
                    </span>
                    <ChevronRight size={13} className="opacity-0 group-hover:opacity-40" />
                  </button>
                ))}

                <div className="mt-3 pt-3 border-t border-base-200">
                  <button
                    onClick={clearChat}
                    className="w-full btn btn-ghost btn-xs rounded-2xl text-[11px] opacity-40 hover:opacity-70"
                  >
                    Effacer la conversation
                  </button>
                </div>
              </div>

              {/* Chat */}
              <div
                className="bg-base-100 rounded-3xl border border-base-300 shadow-sm flex flex-col overflow-hidden"
                style={{ height: 560 }}
              >
                <div className="flex items-center gap-3 px-6 py-4 border-b border-base-200">
                  <div className="w-9 h-9 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                    <Bot size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Assistant Support</p>
                    <p className="text-[11px] opacity-40">
                      Réservé aux questions sur l'espace agence
                    </p>
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                    <span className="text-[11px] opacity-40">En ligne</span>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                  {messages.map((msg, i) => (
                    <ChatBubble key={i} msg={msg} />
                  ))}
                  {loading && <TypingIndicator />}
                  <div ref={bottomRef} />
                </div>

                <div className="px-5 py-4 border-t border-base-200">
                  <div className="flex items-end gap-3">
                    <textarea
                      ref={inputRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKey}
                      placeholder="Posez votre question…"
                      disabled={loading}
                      className="flex-1 resize-none bg-base-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                    <button
                      onClick={() => send(input)}
                      disabled={loading || !input.trim()}
                      className="btn btn-primary rounded-2xl w-12 h-12 p-0"
                    >
                      <Send size={16} />
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* OVERLAY */}
      {overlay && (
        <Overlay onClose={() => setOverlay(false)}>
          <h2 className="text-xl font-extrabold mb-4">
            Fonctionnalités de l'espace agence
          </h2>

          <div className="space-y-3 overflow-y-auto">
            {[
              'Gestion des hôtels',
              'Gestion des chambres',
              'Gestion des réservations',
              'Archivage',
              'Statistiques',
              'Support',
            ].map((t) => (
              <div key={t} className="p-3 border border-base-200 rounded-2xl">
                <p className="font-semibold text-sm">{t}</p>
              </div>
            ))}
          </div>
        </Overlay>
      )}
    </div>
  )
}

export default SupportAgence