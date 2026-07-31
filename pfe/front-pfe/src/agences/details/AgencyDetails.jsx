import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../../api/api'
import Navbar from '../../components/Navbar'
import Sidebar from '../../components/Sidebar'
import toast from 'react-hot-toast'
import boosterLogo from '../../assets/boosterbc.png'
import {
  ChevronLeft, Building2, BedDouble, CalendarCheck,
  LayoutGrid, X, FileText, Download, CheckCircle, XCircle,
  Clock, Pencil, CalendarDays, Percent, Mail, Phone,
  UserCheck, Activity, TrendingUp, CreditCard, AlertTriangle,
} from 'lucide-react'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts'

const PIE_COLORS = ['#6366f1', '#f59e0b', '#22c55e', '#ec4899', '#14b8a6', '#f97316', '#8b5cf6']

const STATUS_CFG = {
  PENDING: { label: 'En attente', color: 'text-amber-500',  bg: 'bg-amber-500/10 border-amber-500/20',   dot: '#f59e0b', icon: <Clock size={13} /> },
  ACTIVE:  { label: 'Actif',      color: 'text-emerald-500', bg: 'bg-emerald-500/10 border-emerald-500/20', dot: '#22c55e', icon: <CheckCircle size={13} /> },
  ENDED:   { label: 'Résilié',    color: 'text-red-500',    bg: 'bg-red-500/10 border-red-500/20',         dot: '#ef4444', icon: <XCircle size={13} /> },
}

const fmtDate     = (d) => d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
const fmtDateFull = (d) => d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long',  year: 'numeric' }) : 'Indéterminée'

// ─── PDF Generator (matches AgencyContract style) ──────────────────────────────
async function generateContractPDF(contract) {
  if (!window.jspdf) {
    await new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
      s.onload = resolve; s.onerror = reject
      document.head.appendChild(s)
    })
  }
  const { jsPDF } = window.jspdf
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })

  const W = 210, H = 297
  const ML = 18, MR = 18
  const CW = W - ML - MR

  const NAVY    = [30, 41, 59]
  const PINK    = [236, 64, 122]
  const PINK_LT = [252, 228, 236]
  const BLACK   = [18, 18, 18]
  const DGRAY   = [60, 60, 60]
  const MGRAY   = [110, 110, 110]
  const LGRAY   = [210, 210, 210]
  const XGRAY   = [245, 245, 245]
  const WHITE   = [255, 255, 255]

  const sans = (sz, bold = false) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(sz) }
  const tc   = (...rgb) => doc.setTextColor(...rgb)
  const fc   = (...rgb) => doc.setFillColor(...rgb)
  const dc   = (...rgb) => doc.setDrawColor(...rgb)

  const line = (x1, y1, x2, y2, w = 0.3, col = LGRAY) => {
    dc(...col); doc.setLineWidth(w); doc.line(x1, y1, x2, y2)
  }

  const filledRect = (x, y, w, h, r = 0, fill = WHITE, stroke = null, sw = 0.3) => {
    fc(...fill); if (stroke) dc(...stroke); else dc(...fill)
    doc.setLineWidth(sw)
    if (r > 0) doc.roundedRect(x, y, w, h, r, r, stroke ? 'FD' : 'F')
    else        doc.rect(x, y, w, h, stroke ? 'FD' : 'F')
  }

  const agencyName  = contract.agency?.name  || '—'
  const agencyEmail = contract.agency?.email || '—'
  const fee         = contract.platformFeePercent
  const net         = 100 - fee
  const startFmt    = fmtDateFull(contract.startDate)
  const endFmt      = fmtDateFull(contract.endDate)
  const generatedOn = fmtDateFull(new Date())
  const contractRef = `CTR-${contract.id.toString(36).toUpperCase().padStart(6, '0')}`

  const stLB = { PENDING: 'EN ATTENTE', ACTIVE: 'ACTIF', ENDED: 'RÉSILIÉ' }
  const stBG = { PENDING: [255, 243, 205], ACTIVE: [...PINK_LT], ENDED: [255, 235, 238] }
  const stTX = { PENDING: [121, 85, 72],  ACTIVE: [...PINK], ENDED: [183, 28, 28] }

  // PAGE BG
  fc(...WHITE); doc.rect(0, 0, W, H, 'F')

  // HEADER — navy
  fc(...NAVY); doc.rect(0, 0, W, 36, 'F')

  // Logo — 52×28
  try {
    doc.addImage(boosterLogo, 'PNG', ML, 4, 52, 28)
  } catch (_) {
    sans(14, true); tc(...PINK)
    doc.text('Booster', ML, 22)
    sans(14, true); tc(...WHITE)
    doc.text('BC', ML + doc.getTextWidth('Booster '), 22)
  }

  sans(8); tc(...LGRAY)
  doc.text('CONTRAT DE PARTENARIAT', W - MR, 13, { align: 'right' })
  sans(7); tc(...MGRAY)
  doc.text(`Réf. ${contractRef}  ·  Émis le ${generatedOn}`, W - MR, 19, { align: 'right' })

  const stLabel = stLB[contract.status] || 'EN ATTENTE'
  const stBgC   = stBG[contract.status] || stBG.PENDING
  const stTxC   = stTX[contract.status] || stTX.PENDING
  fc(...stBgC); doc.setLineWidth(0)
  doc.roundedRect(W - MR - 26, 24, 26, 8, 1.5, 1.5, 'F')
  sans(6.5, true); tc(...stTxC)
  doc.text(stLabel, W - MR - 13, 29.2, { align: 'center' })

  // Pink stripe
  fc(...PINK); doc.rect(0, 36, W, 2.5, 'F')

  // TITLE
  let y = 50
  sans(18, true); tc(...BLACK)
  doc.text('CONTRAT DE', ML, y)
  tc(...PINK)
  doc.text('PARTENARIAT', ML + doc.getTextWidth('CONTRAT DE '), y)
  y += 6
  sans(8); tc(...MGRAY)
  doc.text(`Conclu entre HoteLink SAS et ${agencyName}, prenant effet le ${startFmt}.`, ML, y, { maxWidth: CW })
  y += 10
  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // SECTION HELPER
  const section = (num, title, y0) => {
    fc(...PINK); doc.rect(ML, y0, 1.5, 7, 'F')
    filledRect(ML + 4, y0, 7, 7, 1.5, NAVY)
    sans(7, true); tc(...WHITE)
    doc.text(num, ML + 7.5, y0 + 5, { align: 'center' })
    sans(10, true); tc(...BLACK)
    doc.text(title, ML + 14, y0 + 5.2)
    return y0 + 11
  }

  const bodyText = (text, y0, maxW = CW) => {
    sans(9); tc(...DGRAY)
    const lines = doc.splitTextToSize(text, maxW)
    doc.text(lines, ML, y0)
    return y0 + lines.length * 5.2
  }

  // I. PARTIES
  y = section('I', 'Les parties', y)
  const cardW = (CW - 5) / 2

  filledRect(ML, y, cardW, 26, 2, XGRAY, LGRAY, 0.3)
  sans(7, true); tc(...MGRAY); doc.text('LA PLATEFORME', ML + 4, y + 6)
  sans(9, true); tc(...BLACK); doc.text('HoteLink SAS', ML + 4, y + 12)
  sans(8); tc(...DGRAY); doc.text('Tunis, Tunisie', ML + 4, y + 18)
  sans(7); tc(...PINK); doc.text('contact@hotelink.tn', ML + 4, y + 23)

  const ax = ML + cardW + 5
  filledRect(ax, y, cardW, 26, 2, PINK_LT, PINK, 0.4)
  sans(7, true); tc(...PINK); doc.text("L'AGENCE", ax + 4, y + 6)
  sans(9, true); tc(...BLACK)
  const nameLines = doc.splitTextToSize(agencyName, cardW - 8)
  doc.text(nameLines, ax + 4, y + 12)
  sans(7); tc(...DGRAY); doc.text(agencyEmail, ax + 4, y + 23)
  y += 32

  if (contract.patente) {
    sans(8); tc(...MGRAY); doc.text('N° Patente : ', ML, y)
    sans(8, true); tc(...BLACK); doc.text(contract.patente, ML + doc.getTextWidth('N° Patente : '), y)
    y += 6
  }

  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // II. OBJET
  y = section('II', 'Objet du contrat', y)
  y = bodyText(`La Plateforme met à disposition de l'Agence son infrastructure numérique de gestion hôtelière, incluant la publication des établissements, le traitement des réservations et le règlement sécurisé des paiements via HoteLink.`, y) + 4
  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // III. DURÉE
  y = section('III', 'Durée du contrat', y)
  filledRect(ML, y, CW, 16, 2, XGRAY, LGRAY, 0.3)
  const col1 = ML + CW * 0.25, col2 = ML + CW * 0.75
  sans(7, true); tc(...MGRAY)
  doc.text('DATE DE DÉBUT', ML + 4, y + 5)
  doc.text('DATE DE FIN', col2 - 4, y + 5, { align: 'right' })
  sans(9, true); tc(...BLACK)
  doc.text(startFmt, ML + 4, y + 12)
  doc.text(endFmt, col2 - 4, y + 12, { align: 'right' })
  fc(...PINK); doc.setLineWidth(0)
  doc.triangle(col1, y + 8, col2 - CW * 0.25, y + 8, (col1 + col2 - CW * 0.25) / 2, y + 13, 'F')
  y += 22
  sans(8); tc(...MGRAY)
  doc.text(`Sauf résiliation anticipée dans les conditions prévues à l'Article VII.`, ML, y)
  y += 8
  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // IV. CONDITIONS FINANCIÈRES
  y = section('IV', 'Conditions financières', y)
  y = bodyText(`En contrepartie des services rendus, l'Agence verse à la Plateforme une commission calculée sur le montant brut HT de chaque transaction traitée via HoteLink :`, y) + 4

  // Table header — navy
  filledRect(ML, y, CW, 8, 0, NAVY)
  sans(7, true); tc(...WHITE)
  doc.text('Désignation',  ML + 4,         y + 5.5)
  doc.text('Taux',         ML + CW * 0.56, y + 5.5, { align: 'center' })
  doc.text('Bénéficiaire', ML + CW - 4,    y + 5.5, { align: 'right' })
  y += 8

  filledRect(ML, y, CW, 9, 0, PINK_LT, PINK, 0.3)
  sans(8); tc(...BLACK); doc.text('Commission plateforme', ML + 4, y + 6)
  sans(9, true); tc(...PINK); doc.text(`${fee} %`, ML + CW * 0.56, y + 6, { align: 'center' })
  sans(8); tc(...DGRAY); doc.text('HoteLink SAS', ML + CW - 4, y + 6, { align: 'right' })
  y += 9

  filledRect(ML, y, CW, 9, 0, XGRAY, LGRAY, 0.3)
  sans(8); tc(...BLACK); doc.text('Revenu net agence', ML + 4, y + 6)
  sans(9, true); tc(...BLACK); doc.text(`${net} %`, ML + CW * 0.56, y + 6, { align: 'center' })
  sans(8); tc(...DGRAY); doc.text(agencyName, ML + CW - 4, y + 6, { align: 'right' })
  y += 12

  sans(7, true); tc(...MGRAY)
  doc.text(`Plateforme ${fee}%`, ML, y)
  doc.text(`Vous ${net}%`, W - MR, y, { align: 'right' })
  y += 4
  fc(230, 230, 230); dc(230, 230, 230); doc.setLineWidth(0)
  doc.roundedRect(ML, y, CW, 4, 2, 2, 'F')
  if (fee > 0) { fc(...PINK); doc.roundedRect(ML, y, CW * (fee / 100), 4, 2, 2, 'F') }
  y += 8
  sans(8); tc(...MGRAY)
  doc.text(`Le règlement s'effectue par virement bancaire sous 30 jours ouvrés suivant la clôture de chaque période mensuelle.`, ML, y, { maxWidth: CW })
  y += 12
  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // V. CONFIDENTIALITÉ
  y = section('V', 'Confidentialité', y)
  y = bodyText(`Les deux parties s'engagent à garder confidentielles toutes les informations non publiques échangées dans le cadre de cet Accord. Aucune divulgation à des tiers sans consentement écrit préalable, sauf obligation légale.`, y) + 4
  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // VI. OBLIGATIONS
  y = section('VI', 'Obligations des parties', y)
  const obligations = [
    {
      party: 'HoteLink SAS',
      color: NAVY,
      items: ['Mettre à disposition la plateforme 24h/24 et 7j/7', 'Assurer le traitement sécurisé des paiements', 'Fournir un support technique dédié', 'Reverser le net agence sous 30 jours ouvrés'],
    },
    {
      party: agencyName,
      color: PINK,
      items: ["Maintenir l'exactitude des données hôtelières publiées", 'Respecter les tarifs et disponibilités annoncés', 'Traiter les réservations dans les délais convenus', 'Informer HoteLink de toute modification substantielle'],
    },
  ]
  const colW2 = (CW - 5) / 2
  const oblY  = y
  let maxY    = oblY
  obligations.forEach(({ party, color, items }, i) => {
    const ox = ML + i * (colW2 + 5)
    filledRect(ox, oblY, colW2, 8 + items.length * 7 + 2, 2, XGRAY, LGRAY, 0.3)
    sans(7, true); tc(...color); doc.text(party.toUpperCase(), ox + 4, oblY + 6)
    let iy = oblY + 12
    items.forEach(item => {
      fc(...color); doc.circle(ox + 5, iy - 1.5, 0.8, 'F')
      sans(8); tc(...DGRAY)
      const wrp = doc.splitTextToSize(item, colW2 - 14)
      doc.text(wrp, ox + 9, iy)
      iy += wrp.length * 5.2 + 1.5
    })
    maxY = Math.max(maxY, iy + 4)
  })
  y = maxY + 4
  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // VII. NOTES
  let sigNum = 'VII'
  if (contract.notes) {
    y = section('VII', 'Dispositions particulières', y)
    const noteLines = doc.splitTextToSize(contract.notes, CW - 12)
    const noteH = noteLines.length * 5.2 + 10
    filledRect(ML, y - 2, CW, noteH, 2, PINK_LT, PINK, 0.5)
    fc(...PINK); doc.rect(ML, y - 2, 2.5, noteH, 'F')
    sans(8.5); tc(...BLACK); doc.text(noteLines, ML + 7, y + 5)
    y += noteH + 8
    line(ML, y, W - MR, y, 0.3, LGRAY); y += 8
    sigNum = 'VIII'
  }

  // SIGNATURES
  y = section(sigNum, 'Signatures', y)
  const sigW = (CW - 6) / 2
  ;[
    { label: 'Pour HoteLink SAS',  accent: NAVY },
    { label: `Pour ${agencyName}`, accent: PINK },
  ].forEach(({ label, accent }, i) => {
    const sx = ML + i * (sigW + 6)
    filledRect(sx, y, sigW, 28, 2, WHITE, LGRAY, 0.4)
    fc(...accent); doc.rect(sx, y, sigW, 2.5, 'F')
    sans(7, true); tc(...accent)
    doc.text(label.toUpperCase(), sx + sigW / 2, y + 9, { align: 'center' })
    dc(...LGRAY); doc.setLineWidth(0.3)
    doc.line(sx + 8, y + 22, sx + sigW - 8, y + 22)
    sans(6.5); tc(...LGRAY)
    doc.text('Signature & cachet', sx + sigW / 2, y + 26.5, { align: 'center' })
  })
  y += 34

  // FOOTER — navy
  fc(...PINK); doc.rect(0, H - 12, W, 1.5, 'F')
  fc(...NAVY); doc.rect(0, H - 10.5, W, 10.5, 'F')
  sans(6.5); tc(...LGRAY)
  doc.text('Document confidentiel — destiné exclusivement aux parties signataires.', ML, H - 5)
  doc.text(`HoteLink © ${new Date().getFullYear()}  ·  ${contractRef}`, W - MR, H - 5, { align: 'right' })
  tc(150, 150, 150); doc.text('1', W / 2, H - 5, { align: 'center' })

  doc.save(`HoteLink_Contrat_${agencyName.replace(/\s+/g, '_')}_${contractRef}.pdf`)
}

// ─── Overlay shell ─────────────────────────────────────────────────────────────
function Overlay({ onClose, children, wide = false }) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(8px)' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-base-100 w-full relative shadow-2xl overflow-hidden"
        style={{ maxWidth: wide ? 960 : 720, borderRadius: 28, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
      >
        <button onClick={onClose} className="btn btn-sm btn-circle btn-ghost absolute z-10" style={{ top: 14, right: 14 }}>
          <X size={14} />
        </button>
        {children}
      </div>
    </div>
  )
}

// ─── Inline contract viewer ────────────────────────────────────────────────────
function ContractViewer({ contract }) {
  const SYS = { fontFamily: 'system-ui, sans-serif' }
  const C   = { fontFamily: 'Georgia, "Times New Roman", serif', color: '#1c1c1c' }
  const startFmt = fmtDateFull(contract.startDate)
  const endFmt   = fmtDateFull(contract.endDate)
  const fee = contract.platformFeePercent
  const net = 100 - fee
  const stamp = {
    PENDING: { label: 'EN ATTENTE', color: '#92400e' },
    ACTIVE:  { label: 'ACTIF',      color: '#14532d' },
    ENDED:   { label: 'RÉSILIÉ',    color: '#7f1d1d' },
  }[contract.status] || { label: 'EN ATTENTE', color: '#92400e' }
  const contractRef = `CTR-${contract.id.toString(36).toUpperCase().padStart(6, '0')}`

  return (
    <div style={{ background: '#f7f5f0', ...C, padding: '40px 44px 32px', position: 'relative', overflowY: 'auto', flex: 1 }}>
      {contract.status === 'ENDED' && (
        <div style={{ position: 'absolute', top: '38%', left: '50%', transform: 'translate(-50%,-50%) rotate(-28deg)', fontSize: 72, fontWeight: 900, color: 'rgba(180,0,0,0.06)', ...SYS, pointerEvents: 'none', userSelect: 'none', whiteSpace: 'nowrap', zIndex: 0 }}>RÉSILIÉ</div>
      )}
      {/* Letterhead */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2.5px solid #1c1c1c', paddingBottom: 14, marginBottom: 22, position: 'relative', zIndex: 1 }}>
        <div>
          <p style={{ fontSize: 20, fontWeight: 900, letterSpacing: '-0.03em', margin: 0, ...SYS }}>HOTELINK</p>
          <p style={{ fontSize: 9, color: '#888', letterSpacing: '0.14em', textTransform: 'uppercase', margin: '3px 0 0', ...SYS }}>Plateforme de gestion hôtelière</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <p style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', margin: 0, ...SYS }}>Contrat de Partenariat</p>
          <p style={{ fontSize: 9, color: '#999', margin: '4px 0 6px', ...SYS }}>Réf. {contractRef} · Émis le {fmtDateFull(contract.createdAt)}</p>
          <span style={{ display: 'inline-block', border: `1.5px solid ${stamp.color}`, borderRadius: 3, padding: '2px 9px', fontSize: 8, fontWeight: 900, letterSpacing: '0.2em', color: stamp.color, ...SYS }}>{stamp.label}</span>
        </div>
      </div>
      <Section label="Article 1 — Parties au contrat">
        <p style={{ fontSize: 12, lineHeight: 1.85, margin: '0 0 8px' }}>Le présent contrat est conclu entre <strong>HoteLink</strong>, plateforme de gestion hôtelière, ci-après désignée <strong>« la Plateforme »</strong> ;</p>
        <p style={{ fontSize: 12, lineHeight: 1.85, margin: 0 }}>Et <strong>{contract.agency?.name}</strong> ({contract.agency?.email}), ci-après désignée <strong>« l'Agence »</strong>.</p>
      </Section>
      <Section label="Article 2 — Objet">
        <p style={{ fontSize: 12, lineHeight: 1.85, margin: 0 }}>Le présent contrat définit les conditions dans lesquelles l'Agence utilise la Plateforme HoteLink pour la gestion et la commercialisation de ses établissements hôteliers, ainsi que les modalités de rémunération applicables entre les parties.</p>
      </Section>
      <Section label="Article 3 — Conditions financières">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 12 }}>
          <thead>
            <tr style={{ background: '#1c1c1c' }}>
              {['Désignation', 'Taux', 'Bénéficiaire'].map(h => (
                <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#fff', fontSize: 9, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', ...SYS }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr style={{ borderBottom: '1px solid #d4d0c8' }}>
              <td style={{ padding: '10px 12px', fontStyle: 'italic' }}>Commission plateforme</td>
              <td style={{ padding: '10px 12px' }}><strong style={{ fontSize: 18, fontWeight: 900, ...SYS }}>{fee}%</strong></td>
              <td style={{ padding: '10px 12px', color: '#555' }}>HoteLink</td>
            </tr>
            <tr style={{ background: '#efede8' }}>
              <td style={{ padding: '10px 12px', fontStyle: 'italic' }}>Revenu net agence</td>
              <td style={{ padding: '10px 12px' }}><strong style={{ fontSize: 18, fontWeight: 900, ...SYS }}>{net}%</strong></td>
              <td style={{ padding: '10px 12px', color: '#555' }}>{contract.agency?.name}</td>
            </tr>
          </tbody>
        </table>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
          <tbody>
            {[
              ['Patente',       contract.patente || '—'],
              ["Prise d'effet", startFmt],
              ['Échéance',      endFmt],
            ].map(([label, val]) => (
              <tr key={label} style={{ borderBottom: '1px solid #d4d0c8' }}>
                <td style={{ padding: '7px 12px', fontWeight: 700, width: '38%', ...SYS, fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#888' }}>{label}</td>
                <td style={{ padding: '7px 12px' }}>{val}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
      <Section label="Article 4 — Obligations des parties">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            { title: "HoteLink s'engage à", items: ['Mettre à disposition la plateforme 24h/24', 'Assurer le traitement sécurisé des paiements', 'Fournir un support technique dédié', 'Reverser le net agence sous 30 jours ouvrés'] },
            { title: `${contract.agency?.name} s'engage à`, items: ["Maintenir l'exactitude des données hôtelières", 'Respecter les tarifs et disponibilités publiés', 'Traiter les réservations dans les délais convenus', 'Informer HoteLink de toute modification majeure'] },
          ].map(({ title, items }) => (
            <div key={title} style={{ border: '1px solid #d4d0c8', padding: '10px 14px', background: '#faf9f5' }}>
              <p style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#555', margin: '0 0 8px', ...SYS }}>{title}</p>
              {items.map(item => <p key={item} style={{ fontSize: 11, lineHeight: 1.7, margin: '0 0 2px', paddingLeft: 12, textIndent: '-12px', color: '#333' }}>— {item}</p>)}
            </div>
          ))}
        </div>
      </Section>
      {contract.notes && (
        <Section label="Article 5 — Dispositions particulières">
          <p style={{ fontSize: 12, lineHeight: 1.85, fontStyle: 'italic', borderLeft: '3px solid #c0b99a', paddingLeft: 12, color: '#444', margin: 0 }}>{contract.notes}</p>
        </Section>
      )}
      <Section label={`Article ${contract.notes ? '6' : '5'} — Signatures`}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {['Pour HoteLink', `Pour ${contract.agency?.name}`].map(label => (
            <div key={label} style={{ border: '1px solid #d4d0c8', padding: '12px 16px 10px' }}>
              <p style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#888', margin: '0 0 28px', ...SYS }}>{label}</p>
              <div style={{ borderBottom: '1px solid #aaa', marginBottom: 6 }} />
              <p style={{ fontSize: 8, color: '#bbb', textAlign: 'center', margin: 0, letterSpacing: '0.1em', textTransform: 'uppercase', ...SYS }}>Signature &amp; cachet</p>
            </div>
          ))}
        </div>
      </Section>
      <div style={{ borderTop: '1px solid #d4d0c8', paddingTop: 10, display: 'flex', justifyContent: 'flex-end', position: 'relative', zIndex: 1 }}>
        <p style={{ fontSize: 9, color: '#bbb', margin: 0, ...SYS }}>Document confidentiel · HoteLink © {new Date().getFullYear()}</p>
      </div>
    </div>
  )
}

function Section({ label, children }) {
  const SYS = { fontFamily: 'system-ui, sans-serif' }
  return (
    <div style={{ marginBottom: 20, position: 'relative', zIndex: 1 }}>
      <p style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#777', borderBottom: '1px solid #d4d0c8', paddingBottom: 5, marginBottom: 10, ...SYS }}>{label}</p>
      {children}
    </div>
  )
}

// ─── Resiliation confirmation toast ───────────────────────────────────────────
function showResiliationToast(agencyName, onConfirm) {
  toast.custom((t) => (
    <div
      className={`${t.visible ? 'animate-enter' : 'animate-leave'} pointer-events-auto flex flex-col gap-0 overflow-hidden shadow-2xl`}
      style={{
        width: 380,
        borderRadius: 20,
        background: '#fff',
        border: '1px solid #fecaca',
      }}
    >
      {/* Red header band */}
      <div style={{ background: 'linear-gradient(135deg, #7f1d1d 0%, #b91c1c 100%)', padding: '16px 20px 14px' }}>
        <div className="flex items-center gap-3">
          <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 10, padding: 8 }}>
            <AlertTriangle size={18} color="#fca5a5" />
          </div>
          <div>
            <p style={{ color: '#fff', fontWeight: 900, fontSize: 13, margin: 0, letterSpacing: '-0.01em' }}>
              Résilier ce contrat ?
            </p>
            <p style={{ color: '#fca5a5', fontSize: 10, margin: '2px 0 0', fontWeight: 600 }}>
              Action irréversible
            </p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: '14px 20px 16px' }}>
        <p style={{ fontSize: 12, color: '#374151', lineHeight: 1.6, margin: '0 0 4px' }}>
          Vous êtes sur le point de résilier le contrat de
        </p>
        <p style={{ fontSize: 13, fontWeight: 900, color: '#111827', margin: '0 0 10px', fontStyle: 'italic' }}>
          {agencyName}
        </p>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '8px 12px', marginBottom: 14 }}>
          <p style={{ fontSize: 10.5, color: '#991b1b', margin: 0, lineHeight: 1.5, fontWeight: 600 }}>
            ⚠️ L'agence sera désactivée immédiatement et ne pourra plus accepter de réservations.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => toast.dismiss(t.id)}
            style={{
              flex: 1, padding: '9px 0', borderRadius: 10, border: '1px solid #e5e7eb',
              background: '#f9fafb', fontWeight: 700, fontSize: 12, cursor: 'pointer', color: '#374151',
            }}
          >
            Annuler
          </button>
          <button
            onClick={async () => {
              toast.dismiss(t.id)
              await onConfirm()
            }}
            style={{
              flex: 1, padding: '9px 0', borderRadius: 10, border: 'none',
              background: 'linear-gradient(135deg, #b91c1c 0%, #dc2626 100%)',
              fontWeight: 800, fontSize: 12, cursor: 'pointer', color: '#fff',
              letterSpacing: '0.01em',
            }}
          >
            Résilier définitivement
          </button>
        </div>
      </div>
    </div>
  ), { duration: Infinity })
}

// ─── Contract Overlay (view + update inline + actions) ─────────────────────────
function ContractOverlay({ contract, agencyId, onClose, onRefresh }) {
  const [mode, setMode]               = useState('view')
  const [action, setAction]           = useState(false)
  const [downloading, setDownloading] = useState(false)

  const [editFee,   setEditFee]   = useState('')
  const [editStart, setEditStart] = useState('')
  const [editEnd,   setEditEnd]   = useState('')

  const openUpdate = () => {
    setEditFee(String(contract.platformFeePercent))
    setEditStart(contract.startDate ? new Date(contract.startDate).toISOString().slice(0, 10) : '')
    setEditEnd(contract.endDate     ? new Date(contract.endDate).toISOString().slice(0, 10)   : '')
    setMode('update')
  }

  const handleSave = async () => {
    const fee = Number(editFee)
    if (!fee || fee < 1 || fee > 99) return toast.error('Commission invalide (1–99)')
    if (editEnd && editStart && new Date(editEnd) <= new Date(editStart)) return toast.error('Date de fin antérieure à la date de début')
    try {
      setAction(true)
      await api.patch(`/contracts/agency/${agencyId}`, {
        platformFeePercent: fee,
        ...(editStart && { startDate: editStart }),
        ...(editEnd   && { endDate:   editEnd }),
      })
      toast.success('Contrat mis à jour ✓')
      onRefresh()
      setMode('view')
    } catch (e) { toast.error(e.response?.data?.message || 'Erreur mise à jour') }
    finally { setAction(false) }
  }

  const handleActivate = async () => {
    try {
      setAction(true)
      await api.patch(`/contracts/agency/${agencyId}/activate`)
      toast.success('Contrat activé ✓')
      onRefresh(); onClose()
    } catch (e) { toast.error(e.response?.data?.message || 'Erreur activation') }
    finally { setAction(false) }
  }

  const handleEnd = () => {
    showResiliationToast(contract.agency?.name || 'cette agence', async () => {
      try {
        setAction(true)
        await api.patch(`/contracts/agency/${agencyId}/end`)
        toast.success('Contrat résilié ✓')
        onRefresh(); onClose()
      } catch (e) { toast.error(e.response?.data?.message || 'Erreur résiliation') }
      finally { setAction(false) }
    })
  }

  const handleDownload = async () => {
    try { setDownloading(true); await generateContractPDF(contract); toast.success('PDF téléchargé ✓') }
    catch { toast.error('Erreur génération PDF') }
    finally { setDownloading(false) }
  }

  const isEnded = contract.status === 'ENDED'

  return (
    <Overlay onClose={onClose}>
      <div className="flex flex-col" style={{ maxHeight: '88vh' }}>
        <ContractViewer contract={contract} />

        {/* Update form */}
        {mode === 'update' && (
          <div className="shrink-0 border-t border-base-200 bg-base-100 px-7 py-5">
            <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-4">Modifier le contrat</p>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div>
                <label className="text-[9px] font-black uppercase tracking-widest opacity-50 block mb-1.5">Commission (%)</label>
                <div className="relative">
                  <Percent size={13} className="absolute left-3 top-2.5 opacity-30" />
                  <input type="number" min={1} max={99} value={editFee}
                    onChange={e => setEditFee(e.target.value)}
                    className="input input-bordered input-sm w-full pl-8 font-black text-base" />
                </div>
                {editFee && (
                  <p className="text-[10px] opacity-40 mt-1">Net agence : <span className="text-emerald-500 font-bold">{100 - Number(editFee)}%</span></p>
                )}
              </div>
              <div>
                <label className="text-[9px] font-black uppercase tracking-widest opacity-50 block mb-1.5">Date de début</label>
                <div className="relative">
                  <CalendarDays size={13} className="absolute left-3 top-2.5 opacity-30" />
                  <input type="date" value={editStart}
                    onChange={e => setEditStart(e.target.value)}
                    className="input input-bordered input-sm w-full pl-8 font-medium" />
                </div>
              </div>
              <div>
                <label className="text-[9px] font-black uppercase tracking-widest opacity-50 block mb-1.5">Date de fin</label>
                <div className="relative">
                  <CalendarDays size={13} className="absolute left-3 top-2.5 opacity-30" />
                  <input type="date" value={editEnd} min={editStart || undefined}
                    onChange={e => setEditEnd(e.target.value)}
                    className="input input-bordered input-sm w-full pl-8 font-medium" />
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setMode('view')} className="btn btn-ghost btn-sm font-bold flex-1">Annuler</button>
              <button onClick={handleSave} disabled={action} className="btn btn-primary btn-sm font-bold flex-1">
                {action ? <span className="loading loading-spinner loading-xs" /> : 'Enregistrer les modifications'}
              </button>
            </div>
          </div>
        )}

        {/* Action bar */}
        {mode === 'view' && (
          <div className="shrink-0 border-t border-base-200 bg-base-100 px-6 py-3 flex items-center gap-3">
            <span className={`text-[9px] font-black px-2.5 py-1 rounded-full border ${STATUS_CFG[contract.status]?.bg} ${STATUS_CFG[contract.status]?.color} uppercase tracking-wider`}>
              {STATUS_CFG[contract.status]?.label}
            </span>
            <div className="flex-1" />
            <button onClick={handleDownload} disabled={downloading} className="btn btn-ghost btn-sm gap-2 font-bold border border-base-300">
              {downloading ? <span className="loading loading-spinner loading-xs" /> : <><Download size={13} /> PDF</>}
            </button>
            {contract.status === 'PENDING' && (
              <button onClick={handleActivate} disabled={action} className="btn btn-sm gap-2 font-bold bg-emerald-600 text-white border-0 hover:bg-emerald-700">
                {action ? <span className="loading loading-spinner loading-xs" /> : <><CheckCircle size={13} /> Activer</>}
              </button>
            )}
            {!isEnded && (
              <button onClick={openUpdate} className="btn btn-sm gap-2 font-bold btn-outline">
                <Pencil size={13} /> Modifier
              </button>
            )}
            {contract.status === 'ACTIVE' && (
              <button onClick={handleEnd} disabled={action} className="btn btn-sm gap-2 font-bold bg-red-700 text-white border-0 hover:bg-red-800">
                {action ? <span className="loading loading-spinner loading-xs" /> : <><XCircle size={13} /> Résilier</>}
              </button>
            )}
          </div>
        )}
      </div>
    </Overlay>
  )
}

// ─── Main AgencyDetails ────────────────────────────────────────────────────────
function AgencyDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [agency,   setAgency]   = useState(null)
  const [contract, setContract] = useState(null)
  const [overlay,  setOverlay]  = useState(null)

  const loadAgency   = useCallback(() =>
    api.get(`/users/agencies/${id}`).then(r => setAgency(r.data)).catch(() => toast.error('Erreur chargement agence')), [id])
  const loadContract = useCallback(() =>
    api.get(`/contracts/agency/${id}`).then(r => setContract(r.data)).catch(() => setContract(null)), [id])

  useEffect(() => { loadAgency(); loadContract() }, [loadAgency, loadContract])

  const handleRefresh = () => { loadAgency(); loadContract() }

  if (!agency) return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />
        <div className="flex-1 ml-64 flex items-center justify-center">
          <span className="loading loading-spinner loading-lg text-primary" />
        </div>
      </div>
    </div>
  )

  const allRooms = agency.hotels?.flatMap(h => h.rooms || []) || []

  const allReservations = agency.hotels?.flatMap(h =>
    (h.rooms || []).flatMap(r =>
      (r.reservations || []).map(res => ({
        ...res,
        roomType:      r.type,
        pricePerNight: r.pricePerNight,
        currency:      r.currency,
        hotelName:     h.name,
        hotelCity:     h.city,
      }))
    )
  ) || []

  const sortedReservations = [...allReservations].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  const recentActivity     = sortedReservations.slice(0, 15)

  const totalHotels       = agency.hotels?.length || 0
  const totalRooms        = allRooms.length
  const totalReservations = allReservations.length
  const approvedRes       = allReservations.filter(r => r.status === 'APPROVED').length
  const pendingRes        = allReservations.filter(r => r.status === 'PENDING').length
  const cancelledRes      = allReservations.filter(r => r.status === 'CANCELED').length
  const reservationRate   = totalReservations > 0 ? Math.round((approvedRes / totalReservations) * 100) : 0

  const totalRevenue = allReservations
    .filter(r => r.status === 'APPROVED' && r.paymentStatus === 'PAID')
    .reduce((sum, r) => sum + (r.totalPrice || 0), 0)

  const roomTypeMap = {}
  allRooms.forEach(r => { roomTypeMap[r.type] = (roomTypeMap[r.type] || 0) + 1 })
  const pieData = Object.entries(roomTypeMap).map(([name, value]) => ({ name, value }))

  const monthlyData = (() => {
    const map = {}
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d   = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' })
      map[key]  = 0
    }
    allReservations.forEach(r => {
      const d   = new Date(r.createdAt)
      const key = d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' })
      if (key in map) map[key]++
    })
    return Object.entries(map).map(([month, count]) => ({ month, count }))
  })()

  const agencyContract = agency.contract

  return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />
        <div className="flex-1 ml-64 p-10">
          <div className="max-w-6xl mx-auto pb-24 space-y-6">

            {/* HEADER */}
            <div>
              <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest opacity-40 hover:opacity-100 mb-3 transition-all">
                <ChevronLeft size={12} /> retour
              </button>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-40 mb-2">Fiche Agence</p>
                  <h1 className="text-5xl font-black uppercase tracking-tighter italic">{agency.name}</h1>
                  <p className="text-[10px] opacity-40 uppercase tracking-[0.3em] mt-1 font-bold">
                    {agency.city && `${agency.city} · `}{agency.country}
                  </p>
                  <div className="flex items-center gap-5 mt-3 flex-wrap">
                    {agency.email && (
                      <span className="flex items-center gap-1.5 text-[11px] opacity-60 font-medium">
                        <Mail size={12} className="opacity-60" />{agency.email}
                      </span>
                    )}
                    {agency.phone && (
                      <span className="flex items-center gap-1.5 text-[11px] opacity-60 font-medium">
                        <Phone size={12} className="opacity-60" />{agency.phone}
                      </span>
                    )}
                    <span className="flex items-center gap-1.5 text-[11px] opacity-50 font-medium">
                      <UserCheck size={12} className="opacity-60" />
                      Inscrit le <strong className="ml-1 opacity-80">{fmtDate(agency.createdAt)}</strong>
                    </span>
                    {agency.updatedAt && agency.updatedAt !== agency.createdAt && (
                      <span className="flex items-center gap-1.5 text-[11px] opacity-40 font-medium">
                        <Clock size={12} /> Modifié le {fmtDate(agency.updatedAt)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <button
                    onClick={() => setOverlay('contract')}
                    className="btn btn-outline btn-sm rounded-2xl gap-2 font-black"
                  >
                    <FileText size={14} /> Contrat
                    {agencyContract && (
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${STATUS_CFG[agencyContract.status]?.bg} ${STATUS_CFG[agencyContract.status]?.color}`}>
                        {STATUS_CFG[agencyContract.status]?.label}
                      </span>
                    )}
                  </button>
                  <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                    agency.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-error/10 text-error'
                  }`}>{agency.status}</span>
                </div>
              </div>
            </div>

            {/* KPI ROW */}
            <div className="grid grid-cols-4 gap-5">
              {[
                { icon: <Building2 size={22} />, label: 'Hôtels', value: totalHotels, sub: 'Établissements actifs', color: 'indigo' },
                { icon: <BedDouble size={22} />, label: 'Chambres', value: totalRooms, sub: 'Toutes propriétés', color: 'amber' },
                {
                  icon: <CalendarCheck size={22} />, label: 'Taux approbation',
                  value: <>{reservationRate}<span className="text-2xl opacity-40">%</span></>,
                  sub: `${approvedRes} approuvées / ${totalReservations} total`, color: 'emerald',
                },
                
              ].map(({ icon, label, value, sub, color }) => (
                <div key={label} className="bg-base-100 rounded-3xl p-7 border border-base-300 shadow-sm group">
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`bg-${color}-500/10 text-${color}-500 p-3 rounded-2xl group-hover:bg-${color}-500 group-hover:text-white transition-colors duration-300`}>{icon}</div>
                    <span className="text-sm opacity-50 font-bold uppercase tracking-tight">{label}</span>
                  </div>
                  <p className={`text-5xl font-black text-${color}-500 mb-1`}>{value}</p>
                  <p className="text-xs opacity-40 italic">{sub}</p>
                </div>
              ))}
            </div>

            {/* ROW 2 */}
            <div className="grid gap-5" style={{ gridTemplateColumns: '1.6fr 1fr' }}>
              <div onClick={() => setOverlay('rooms')} className="bg-base-100 rounded-3xl p-7 border border-base-300 shadow-sm cursor-pointer hover:shadow-lg transition-all group">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p className="font-black text-xl italic uppercase tracking-tighter">Types de Chambres</p>
                    <p className="text-[10px] font-bold opacity-30 uppercase tracking-[0.2em]">Distribution par type</p>
                  </div>
                  <div className="bg-indigo-500/10 text-indigo-500 p-2 rounded-xl group-hover:scale-110 transition-transform"><LayoutGrid size={18} /></div>
                </div>
                {pieData.length === 0 ? (
                  <div className="h-44 flex items-center justify-center opacity-20 text-sm italic">Aucune chambre</div>
                ) : (
                  <div className="flex items-center gap-8">
                    <div style={{ width: 180, height: 180, flexShrink: 0 }}>
                      <ResponsiveContainer width={180} height={180}>
                        <PieChart width={180} height={180}>
                          <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={78} paddingAngle={6} strokeWidth={0}>
                            {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                          </Pie>
                          <Tooltip contentStyle={{ borderRadius: 12, border: 'none', fontSize: 11 }} formatter={(v, n) => [`${v} chambre${v > 1 ? 's' : ''}`, n]} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex flex-col gap-3 flex-1">
                      {pieData.map((item, i) => (
                        <div key={item.name} className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                          <span className="text-xs opacity-60 flex-1 truncate uppercase">{item.name}</span>
                          <span className="text-xs font-black" style={{ color: PIE_COLORS[i % PIE_COLORS.length] }}>{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-base-100 rounded-3xl p-7 border border-base-300 shadow-sm flex flex-col">
                <div className="flex items-center gap-3 mb-6">
                  <div className="bg-emerald-500/10 text-emerald-500 p-3 rounded-2xl"><CalendarCheck size={20} /></div>
                  <div>
                    <p className="font-black text-sm uppercase tracking-tight">Réservations</p>
                    <p className="text-[10px] opacity-40 uppercase font-bold">Vue d'ensemble</p>
                  </div>
                </div>
                <div className="space-y-5 flex-1">
                  {[
                    { label: 'Approuvées', value: approvedRes,  color: '#22c55e' },
                    { label: 'En attente', value: pendingRes,   color: '#f59e0b' },
                    { label: 'Annulées',   value: cancelledRes, color: '#ef4444' },
                  ].map(({ label, value, color }) => (
                    <div key={label}>
                      <div className="flex justify-between text-[10px] font-black uppercase italic mb-1.5">
                        <span className="opacity-50">{label}</span>
                        <span style={{ color }}>{value}</span>
                      </div>
                      <div className="h-1.5 bg-base-200 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-700"
                          style={{ width: totalReservations > 0 ? `${(value / totalReservations) * 100}%` : '0%', background: color }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 pt-4 border-t border-base-200 flex justify-between items-end">
                  <div>
                    <p className="text-[9px] opacity-30 uppercase font-black tracking-widest">Total</p>
                    <p className="text-3xl font-black">{totalReservations}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] opacity-30 uppercase font-black tracking-widest">Taux approbation</p>
                    <p className="text-3xl font-black text-emerald-500">{reservationRate}<span className="text-base opacity-40">%</span></p>
                  </div>
                </div>
              </div>
            </div>

            {/* MONTHLY ACTIVITY + PROFILE */}
            <div className="grid gap-5" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
              <div className="bg-base-100 rounded-3xl p-7 border border-base-300 shadow-sm flex flex-col">
                <div className="flex items-center gap-3 mb-6">
                  <div className="bg-violet-500/10 text-violet-500 p-2.5 rounded-xl"><TrendingUp size={18} /></div>
                  <div>
                    <p className="font-black text-sm uppercase tracking-tight">Activité mensuelle</p>
                    <p className="text-[10px] opacity-40 uppercase font-bold">Réservations — 6 derniers mois</p>
                  </div>
                </div>
                {monthlyData.every(d => d.count === 0) ? (
                  <div className="flex-1 flex items-center justify-center opacity-20 text-sm italic">Aucune activité</div>
                ) : (
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData} barSize={28}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,120,120,0.1)" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 10, fontWeight: 700, opacity: 0.5 }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10, opacity: 0.4 }} axisLine={false} tickLine={false} width={24} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: 'none', fontSize: 11 }} formatter={v => [`${v} réservation${v > 1 ? 's' : ''}`, '']} />
                        <Bar dataKey="count" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="bg-base-100 rounded-3xl p-7 border border-base-300 shadow-sm">
                <div className="flex items-center gap-3 mb-5">
                  <div className="bg-amber-500/10 text-amber-500 p-2.5 rounded-xl"><Activity size={18} /></div>
                  <div>
                    <p className="font-black text-sm uppercase tracking-tight">Profil de l'agence</p>
                    <p className="text-[10px] opacity-40 uppercase font-bold">Informations clés</p>
                  </div>
                </div>
                <div className="space-y-3">
                  {[
                    { label: "Date d'inscription",    value: fmtDate(agency.createdAt), highlight: true },
                    { label: 'Email',                 value: agency.email || '—' },
                    { label: 'Téléphone',             value: agency.phone || '—' },
                    { label: 'Ville / Pays',          value: [agency.city, agency.country].filter(Boolean).join(', ') || '—' },
                    { label: 'Patente',               value: agencyContract?.patente || '—' },
                    { label: 'Commission plateforme', value: agencyContract?.platformFeePercent != null ? `${agencyContract.platformFeePercent}%` : '—' },
                    { label: 'Début contrat',         value: agencyContract?.startDate ? fmtDate(agencyContract.startDate) : '—' },
                    { label: 'Fin contrat',           value: agencyContract?.endDate   ? fmtDate(agencyContract.endDate)   : '—' },
                    { label: 'Statut contrat',        value: STATUS_CFG[agencyContract?.status]?.label || '—' },
                  ].map(({ label, value, highlight }) => (
                    <div key={label} className="flex justify-between items-center py-1.5 border-b border-base-200/60 last:border-0">
                      <span className="text-[10px] font-black uppercase tracking-wider opacity-40">{label}</span>
                      <span className={`text-[11px] font-bold ${highlight ? 'text-violet-500' : 'opacity-70'}`}>{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* HOTELS TABLE */}
            <div className="bg-base-100 rounded-3xl border border-base-300 shadow-sm overflow-hidden">
              <div className="px-7 py-5 border-b border-base-200 flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-indigo-500" />
                <p className="text-[10px] font-black uppercase tracking-widest opacity-40">Inventaire des hôtels</p>
              </div>
              <table className="table table-sm w-full">
                <thead>
                  <tr className="text-[10px] uppercase tracking-widest opacity-40 border-b border-base-200">
                    <th className="py-4 pl-8 font-black">Hôtel</th>
                    <th className="font-black">Ville</th>
                    <th className="font-black">Chambres</th>
                    <th className="font-black text-emerald-500">Disponibles</th>
                    <th className="font-black text-error">Occupées</th>
                    <th className="font-black">Réservations</th>
                  </tr>
                </thead>
                <tbody>
                  {!agency.hotels?.length ? (
                    <tr><td colSpan="6" className="text-center py-16 opacity-25 italic text-sm">Aucun hôtel</td></tr>
                  ) : agency.hotels.map(h => {
                    const total     = h.rooms?.length || 0
                    const available = h.rooms?.filter(r => r.status === 'Available').length || 0
                    const resCount  = h.rooms?.flatMap(r => r.reservations || []).length || 0
                    return (
                      <tr key={h.id} className="border-b border-base-200/50 hover:bg-base-200/30 transition-colors">
                        <td className="pl-8 py-4">
                          <span className="font-black text-sm uppercase italic">{h.name}</span>
                          <span className="block text-[10px] opacity-30 font-bold">{h.country}</span>
                        </td>
                        <td className="text-sm font-bold opacity-60 uppercase">{h.city}</td>
                        <td className="font-black text-sm">{total}</td>
                        <td className="font-black text-sm text-emerald-500">{available}</td>
                        <td className="font-black text-sm text-error">{total - available}</td>
                        <td className="font-black text-sm text-indigo-500">{resCount}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* RECENT RESERVATIONS */}
            <div className="bg-base-100 rounded-3xl border border-base-300 shadow-sm overflow-hidden">
              <div className="px-7 py-5 border-b border-base-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-violet-500" />
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-40">Historique des réservations</p>
                </div>
                <span className="text-[10px] font-bold opacity-30 uppercase">{totalReservations} au total · 15 dernières</span>
              </div>
              {recentActivity.length === 0 ? (
                <div className="py-16 text-center opacity-20 italic text-sm">Aucune réservation pour le moment</div>
              ) : (
                <table className="table table-sm w-full">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-widest opacity-40 border-b border-base-200">
                      <th className="py-4 pl-8 font-black">Date</th>
                      <th className="font-black">Client</th>
                      <th className="font-black">Hôtel / Chambre</th>
                      <th className="font-black">Séjour</th>
                      <th className="font-black">Montant</th>
                      <th className="font-black">Réservation</th>
                      <th className="font-black">Paiement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentActivity.map(res => {
                      const resStatus = {
                        APPROVED: { label: 'Approuvée',  cls: 'bg-emerald-500/10 text-emerald-500' },
                        PENDING:  { label: 'En attente', cls: 'bg-amber-500/10 text-amber-500' },
                        CANCELED: { label: 'Annulée',    cls: 'bg-error/10 text-error' },
                      }[res.status] || { label: res.status, cls: 'opacity-40' }

                      const payStatus = {
                        PAID:    { label: 'Payé',       cls: 'text-emerald-500' },
                        PENDING: { label: 'En attente', cls: 'text-amber-500' },
                        FAILED:  { label: 'Échoué',     cls: 'text-error' },
                      }[res.paymentStatus] || { label: '—', cls: 'opacity-30' }

                      const nights = res.checkIn && res.checkOut
                        ? Math.max(1, Math.round((new Date(res.checkOut) - new Date(res.checkIn)) / 86400000))
                        : null

                      return (
                        <tr key={res.id} className="border-b border-base-200/50 hover:bg-base-200/30 transition-colors">
                          <td className="pl-8 py-3">
                            <span className="text-xs font-bold opacity-70">{fmtDate(res.createdAt)}</span>
                          </td>
                          <td>
                            <span className="text-xs font-bold uppercase">{res.user?.name || '—'}</span>
                            <span className="block text-[10px] opacity-30">{res.user?.email || ''}</span>
                          </td>
                          <td>
                            <span className="text-xs font-black uppercase italic">{res.hotelName}</span>
                            <span className="block text-[10px] opacity-40 uppercase">{res.roomType}</span>
                          </td>
                          <td className="text-xs font-bold opacity-60">
                            {res.checkIn && res.checkOut ? (
                              <span>
                                {fmtDate(res.checkIn)} → {fmtDate(res.checkOut)}
                                {nights && <span className="block text-[10px] opacity-50">{nights} nuit{nights > 1 ? 's' : ''}</span>}
                              </span>
                            ) : '—'}
                          </td>
                          <td className="font-black text-sm">
                            {res.totalPrice != null
                              ? `${res.totalPrice.toLocaleString('fr-FR')} ${res.currency || 'TND'}`
                              : '—'}
                          </td>
                          <td>
                            <span className={`text-[9px] font-black px-2 py-1 rounded-full uppercase tracking-wide ${resStatus.cls}`}>
                              {resStatus.label}
                            </span>
                          </td>
                          <td className={`text-[10px] font-bold ${payStatus.cls}`}>{payStatus.label}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* OVERLAY: rooms */}
      {overlay === 'rooms' && (
        <Overlay onClose={() => setOverlay(null)}>
          <div className="px-9 pt-9 pb-3 shrink-0">
            <h2 className="text-3xl font-black italic uppercase tracking-tighter">Chambres de l'agence</h2>
            <p className="text-[10px] font-bold opacity-30 uppercase tracking-widest mt-1">{totalRooms} chambre{totalRooms > 1 ? 's' : ''} · {totalHotels} hôtel{totalHotels > 1 ? 's' : ''}</p>
          </div>
          <div className="overflow-y-auto px-9 pb-9 space-y-6">
            {!agency.hotels?.length ? (
              <p className="opacity-30 italic text-sm">Aucun hôtel enregistré</p>
            ) : agency.hotels.map(h => {
              const rooms = h.rooms || []
              if (!rooms.length) return null
              return (
                <div key={h.id}>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 rounded-lg bg-indigo-500/10 flex items-center justify-center shrink-0">
                      <Building2 size={12} className="text-indigo-500" />
                    </div>
                    <p className="font-black text-sm uppercase italic tracking-tight">{h.name}</p>
                    <span className="text-[10px] opacity-30 font-bold">{h.city}</span>
                    <span className="ml-auto text-[10px] font-black opacity-40">{rooms.length} chambre{rooms.length > 1 ? 's' : ''}</span>
                  </div>
                  <div className="space-y-2">
                    {rooms.map(r => {
                      const resCount  = r.reservations?.length || 0
                      const isAvail   = r.status === 'Available'
                      const typeColor = PIE_COLORS[pieData.findIndex(p => p.name === r.type) % PIE_COLORS.length] || '#6366f1'
                      return (
                        <div key={r.id} className="flex items-center gap-3 bg-base-200/40 rounded-xl px-4 py-3">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: typeColor }} />
                          <span className="text-xs font-black uppercase flex-1">{r.type}</span>
                          {r.pricePerNight != null && (
                            <span className="text-[10px] font-bold opacity-50">{r.pricePerNight} {r.currency || 'TND'}/nuit</span>
                          )}
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${isAvail ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
                            {isAvail ? 'Disponible' : 'Occupée'}
                          </span>
                          <span className="text-[10px] font-bold text-indigo-500 opacity-70">{resCount} rés.</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
            {pieData.length > 0 && (
              <div className="pt-4 border-t border-base-200">
                <p className="text-[9px] font-black uppercase tracking-widest opacity-30 mb-4">Répartition par type</p>
                <div className="space-y-3">
                  {pieData.map((item, i) => (
                    <div key={item.name} className="space-y-1.5">
                      <div className="flex justify-between text-[10px] font-black uppercase italic">
                        <span>{item.name}</span>
                        <span>{item.value} chambre{item.value > 1 ? 's' : ''}</span>
                      </div>
                      <div className="h-1.5 bg-base-200 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${(item.value / totalRooms) * 100}%`, background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Overlay>
      )}

      {/* OVERLAY: contract */}
      {overlay === 'contract' && (
        contract ? (
          <ContractOverlay
            contract={contract}
            agencyId={Number(id)}
            onClose={() => setOverlay(null)}
            onRefresh={handleRefresh}
          />
        ) : (
          <Overlay onClose={() => setOverlay(null)}>
            <div className="flex-1 flex items-center justify-center flex-col gap-3 opacity-30 p-16">
              <FileText size={40} />
              <p className="text-sm italic">Aucun contrat pour cette agence</p>
            </div>
          </Overlay>
        )
      )}
    </div>
  )
}

export default AgencyDetails