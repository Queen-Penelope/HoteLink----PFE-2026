import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import SidebarAgence from '../components/SidebarAgence'
import api from '../api/api'
import toast from 'react-hot-toast'
import { FileText, Download, Clock, CheckCircle, XCircle, Pencil, X, Save } from 'lucide-react'
import boosterLogo from '../assets/boosterbc.png'

const statusConfig = {
  PENDING: { label: 'En attente de validation', color: 'text-amber-500', bg: 'bg-amber-500/10 border-amber-500/20', icon: <Clock size={16} /> },
  ACTIVE:  { label: 'Contrat actif',            color: 'text-emerald-500', bg: 'bg-emerald-500/10 border-emerald-500/20', icon: <CheckCircle size={16} /> },
  ENDED:   { label: 'Contrat terminé',          color: 'text-error', bg: 'bg-error/10 border-error/20', icon: <XCircle size={16} /> },
}

// ─── PDF Generator ───────────────────────────────────────────────────────────
async function generateContractPDF(contract) {
  if (!window.jspdf) {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
      script.onload = resolve
      script.onerror = reject
      document.head.appendChild(script)
    })
  }
  const { jsPDF } = window.jspdf
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })

  const W = 210, H = 297
  const ML = 18, MR = 18, MT = 20
  const CW = W - ML - MR

  const NAVY    = [30, 41, 59]      // slate-800 — friendly dark navy
  const PINK    = [236, 64, 122]
  const PINK_LT = [252, 228, 236]
  const BLACK   = [18, 18, 18]
  const DGRAY   = [60, 60, 60]
  const MGRAY   = [110, 110, 110]
  const LGRAY   = [210, 210, 210]
  const XGRAY   = [245, 245, 245]
  const WHITE   = [255, 255, 255]

  const sans   = (sz, bold = false) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(sz) }
  const tc     = (...rgb)           => doc.setTextColor(...rgb)
  const fc     = (...rgb)           => doc.setFillColor(...rgb)
  const dc     = (...rgb)           => doc.setDrawColor(...rgb)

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
  const fmtDate = d => d
    ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'Indéterminée'
  const startFmt    = fmtDate(contract.startDate)
  const endFmt      = fmtDate(contract.endDate)
  const generatedOn = fmtDate(new Date())
  const contractRef = `CTR-${Date.now().toString(36).toUpperCase()}`

  const stLB = { PENDING: 'EN ATTENTE', ACTIVE: 'ACTIF', ENDED: 'RÉSILIÉ' }
  const stBG = { PENDING: [255, 243, 205], ACTIVE: [...PINK_LT], ENDED: [255, 235, 238] }
  const stTX = { PENDING: [121, 85, 72],  ACTIVE: [...PINK], ENDED: [183, 28, 28] }

  // ── PAGE BACKGROUND ────────────────────────────────────────────────────────
  fc(...WHITE); doc.rect(0, 0, W, H, 'F')

  // ── HEADER BAND (navy) ─────────────────────────────────────────────────────
  fc(...NAVY); doc.rect(0, 0, W, 36, 'F')

  // Logo — bigger: 52×28
  try {
    doc.addImage(boosterLogo, 'PNG', ML, 4, 52, 28)
  } catch (_) {
    // Fallback text logo
    sans(14, true); tc(...PINK)
    doc.text('Booster', ML, 22)
    sans(14, true); tc(...WHITE)
    doc.text('BC', ML + doc.getTextWidth('Booster '), 22)
  }

  // Title top-right
  sans(8); tc(...LGRAY)
  doc.text('CONTRAT DE PARTENARIAT', W - MR, 13, { align: 'right' })
  sans(7); tc(...MGRAY)
  doc.text(`Réf. ${contractRef}  ·  Émis le ${generatedOn}`, W - MR, 19, { align: 'right' })

  // Status pill
  const stLabel = stLB[contract.status] || 'EN ATTENTE'
  const stBgC   = stBG[contract.status] || stBG.PENDING
  const stTxC   = stTX[contract.status] || stTX.PENDING
  fc(...stBgC); doc.setLineWidth(0); doc.roundedRect(W - MR - 26, 24, 26, 8, 1.5, 1.5, 'F')
  sans(6.5, true); tc(...stTxC)
  doc.text(stLabel, W - MR - 13, 29.2, { align: 'center' })

  // Pink accent stripe below header
  fc(...PINK); doc.rect(0, 36, W, 2.5, 'F')

  // ── MAIN TITLE ─────────────────────────────────────────────────────────────
  let y = 50

  sans(18, true); tc(...BLACK)
  doc.text('CONTRAT DE', ML, y)
  tc(...PINK)
  doc.text('PARTENARIAT', ML + doc.getTextWidth('CONTRAT DE '), y)
  y += 6

  sans(8); tc(...MGRAY)
  doc.text(
    `Conclu entre HoteLink SAS et ${agencyName}, prenant effet le ${startFmt}.`,
    ML, y, { maxWidth: CW }
  )
  y += 10

  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // ── Section helper ─────────────────────────────────────────────────────────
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

  // ── I. PARTIES ─────────────────────────────────────────────────────────────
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
    sans(8); tc(...MGRAY); doc.text(`N° Patente : `, ML, y)
    sans(8, true); tc(...BLACK); doc.text(contract.patente, ML + doc.getTextWidth('N° Patente : '), y)
    y += 6
  }

  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // ── II. OBJET ──────────────────────────────────────────────────────────────
  y = section('II', 'Objet du contrat', y)
  y = bodyText(
    `La Plateforme met à disposition de l'Agence son infrastructure numérique de gestion hôtelière, incluant la publication des établissements, le traitement des réservations et le règlement sécurisé des paiements via HoteLink.`,
    y
  ) + 4
  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // ── III. DURÉE ─────────────────────────────────────────────────────────────
  y = section('III', 'Durée du contrat', y)

  filledRect(ML, y, CW, 16, 2, XGRAY, LGRAY, 0.3)
  const col1 = ML + CW * 0.25, col2 = ML + CW * 0.75
  sans(7, true); tc(...MGRAY)
  doc.text('DATE DE DÉBUT', ML + 4, y + 5)
  doc.text('DATE DE FIN', col2 - 4, y + 5, { align: 'right' })
  sans(9, true); tc(...BLACK)
  doc.text(startFmt, ML + 4, y + 12)
  doc.text(endFmt,   col2 - 4, y + 12, { align: 'right' })

  fc(...PINK); doc.setLineWidth(0)
  doc.triangle(col1, y + 8, col2 - CW * 0.25, y + 8, (col1 + col2 - CW * 0.25) / 2, y + 13, 'F')

  y += 22

  sans(8); tc(...MGRAY)
  doc.text(`Sauf résiliation anticipée dans les conditions prévues à l'Article VII.`, ML, y)
  y += 8
  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // ── IV. CONDITIONS FINANCIÈRES ─────────────────────────────────────────────
  y = section('IV', 'Conditions financières', y)
  y = bodyText(
    `En contrepartie des services rendus, l'Agence verse à la Plateforme une commission calculée sur le montant brut HT de chaque transaction traitée via HoteLink :`,
    y
  ) + 4

  // Table header — navy instead of black
  filledRect(ML, y, CW, 8, 0, NAVY)
  sans(7, true); tc(...WHITE)
  doc.text('Désignation',           ML + 4,          y + 5.5)
  doc.text('Taux',                  ML + CW * 0.56,  y + 5.5, { align: 'center' })
  doc.text('Bénéficiaire',          ML + CW - 4,     y + 5.5, { align: 'right' })
  y += 8

  filledRect(ML, y, CW, 9, 0, PINK_LT, PINK, 0.3)
  sans(8); tc(...BLACK)
  doc.text('Commission plateforme', ML + 4, y + 6)
  sans(9, true); tc(...PINK)
  doc.text(`${fee} %`, ML + CW * 0.56, y + 6, { align: 'center' })
  sans(8); tc(...DGRAY)
  doc.text('HoteLink SAS', ML + CW - 4, y + 6, { align: 'right' })
  y += 9

  filledRect(ML, y, CW, 9, 0, XGRAY, LGRAY, 0.3)
  sans(8); tc(...BLACK)
  doc.text('Revenu net agence', ML + 4, y + 6)
  sans(9, true); tc(...BLACK)
  doc.text(`${net} %`, ML + CW * 0.56, y + 6, { align: 'center' })
  sans(8); tc(...DGRAY)
  doc.text(agencyName, ML + CW - 4, y + 6, { align: 'right' })
  y += 12

  sans(7, true); tc(...MGRAY)
  doc.text(`Plateforme ${fee}%`, ML, y)
  doc.text(`Vous ${net}%`, W - MR, y, { align: 'right' })
  y += 4
  fc(230, 230, 230); dc(230, 230, 230); doc.setLineWidth(0)
  doc.roundedRect(ML, y, CW, 4, 2, 2, 'F')
  if (fee > 0) {
    fc(...PINK)
    doc.roundedRect(ML, y, CW * (fee / 100), 4, 2, 2, 'F')
  }
  y += 8

  sans(8); tc(...MGRAY)
  doc.text(`Le règlement s'effectue par virement bancaire sous 30 jours ouvrés suivant la clôture de chaque période mensuelle.`, ML, y, { maxWidth: CW })
  y += 12

  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // ── V. CONFIDENTIALITÉ ─────────────────────────────────────────────────────
  y = section('V', 'Confidentialité', y)
  y = bodyText(
    `Les deux parties s'engagent à garder confidentielles toutes les informations non publiques échangées dans le cadre de cet Accord. Aucune divulgation à des tiers sans consentement écrit préalable, sauf obligation légale.`,
    y
  ) + 4
  line(ML, y, W - MR, y, 0.3, LGRAY); y += 8

  // ── VI. OBLIGATIONS ────────────────────────────────────────────────────────
  y = section('VI', 'Obligations des parties', y)

  const obligations = [
    {
      party: 'HoteLink SAS',
      color: NAVY,
      items: [
        'Mettre à disposition la plateforme 24h/24 et 7j/7',
        'Assurer le traitement sécurisé des paiements',
        'Fournir un support technique dédié',
        'Reverser le net agence sous 30 jours ouvrés',
      ],
    },
    {
      party: agencyName,
      color: PINK,
      items: [
        "Maintenir l'exactitude des données hôtelières publiées",
        'Respecter les tarifs et disponibilités annoncés',
        'Traiter les réservations dans les délais convenus',
        'Informer HoteLink de toute modification substantielle',
      ],
    },
  ]

  const colW2 = (CW - 5) / 2
  const oblY = y
  let maxY = oblY

  obligations.forEach(({ party, color, items }, i) => {
    const ox = ML + i * (colW2 + 5)
    filledRect(ox, oblY, colW2, 8 + items.length * 7 + 2, 2, XGRAY, LGRAY, 0.3)
    sans(7, true); tc(...color)
    doc.text(party.toUpperCase(), ox + 4, oblY + 6)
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

  // ── VII. NOTES (optional) ──────────────────────────────────────────────────
  let sigNum = 'VII'
  if (contract.notes) {
    y = section('VII', 'Dispositions particulières', y)
    const noteLines = doc.splitTextToSize(contract.notes, CW - 12)
    const noteH = noteLines.length * 5.2 + 10
    filledRect(ML, y - 2, CW, noteH, 2, PINK_LT, PINK, 0.5)
    fc(...PINK); doc.rect(ML, y - 2, 2.5, noteH, 'F')
    sans(8.5); tc(...BLACK)
    doc.text(noteLines, ML + 7, y + 5)
    y += noteH + 8
    line(ML, y, W - MR, y, 0.3, LGRAY); y += 8
    sigNum = 'VIII'
  }

  // ── SIGNATURES ─────────────────────────────────────────────────────────────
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

  // ── FOOTER BAND (navy) ─────────────────────────────────────────────────────
  fc(...PINK); doc.rect(0, H - 12, W, 1.5, 'F')
  fc(...NAVY); doc.rect(0, H - 10.5, W, 10.5, 'F')

  sans(6.5); tc(...LGRAY)
  doc.text('Document confidentiel — destiné exclusivement aux parties signataires.', ML, H - 5)
  doc.text(`HoteLink © ${new Date().getFullYear()}  ·  ${contractRef}`, W - MR, H - 5, { align: 'right' })
  tc(150, 150, 150)
  doc.text('1', W / 2, H - 5, { align: 'center' })

  doc.save(`HoteLink_Contrat_${agencyName.replace(/\s+/g, '_')}_${contractRef}.pdf`)
}

// ─── React component ─────────────────────────────────────────────────────────
export default function AgencyContract() {
  const [contract, setContract]           = useState(null)
  const [loading, setLoading]             = useState(true)
  const [creating, setCreating]           = useState(false)
  const [downloading, setDownloading]     = useState(false)
  const [fee, setFee]                     = useState(10)
  const [notes, setNotes]                 = useState('')
  const [showForm, setShowForm]           = useState(false)
  const [editingNotes, setEditingNotes]   = useState(false)
  const [draftNotes, setDraftNotes]       = useState('')
  const [savingNotes, setSavingNotes]     = useState(false)

  useEffect(() => { fetchContract() }, [])

  const fetchContract = async () => {
    try {
      const res = await api.get('/contracts/mine')
      setContract(res.data)
    } catch (err) {
      if (err.response?.status === 404) setContract(null)
      else toast.error('Erreur de chargement')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async () => {
    try {
      setCreating(true)
      await api.post('/contracts', { platformFeePercent: fee, notes: notes.trim() || undefined })
      toast.success('Contrat soumis — en attente de validation ✓')
      fetchContract()
      setShowForm(false)
      setNotes('')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur')
    } finally {
      setCreating(false)
    }
  }

  const handleSaveNotes = async () => {
    try {
      setSavingNotes(true)
      await api.patch('/contracts/mine/notes', { notes: draftNotes.trim() || null })
      toast.success('Notes enregistrées ✓')
      setContract(prev => ({ ...prev, notes: draftNotes.trim() || null }))
      setEditingNotes(false)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur')
    } finally {
      setSavingNotes(false)
    }
  }

  const startEditNotes = () => {
    setDraftNotes(contract.notes || '')
    setEditingNotes(true)
  }

  const handleDownload = async () => {
    if (!contract) return
    try {
      setDownloading(true)
      await generateContractPDF(contract)
      toast.success('Contrat PDF téléchargé ✓')
    } catch (e) {
      toast.error('Erreur génération PDF')
    } finally {
      setDownloading(false)
    }
  }

  if (loading) return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <SidebarAgence />
        <div className="flex-1 ml-64 flex items-center justify-center">
          <span className="loading loading-spinner loading-lg text-primary" />
        </div>
      </div>
    </div>
  )

  const s = contract ? (statusConfig[contract.status] || statusConfig.PENDING) : null

  return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <SidebarAgence />
        <div className="flex-1 ml-64 p-10">
          <div className="max-w-xl mx-auto space-y-5">

            {/* Page heading */}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40 mb-1">Espace Agence</p>
              <h1 className="text-3xl font-black uppercase tracking-tight">
                Mon <span className="text-primary">Contrat</span>
              </h1>
            </div>

            {/* Empty state */}
            {!contract && !showForm && (
              <div className="bg-base-100 border border-base-300 rounded-2xl p-10 flex flex-col items-center text-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <FileText size={26} className="text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-black uppercase tracking-tight mb-1">Aucun contrat</h2>
                  <p className="text-sm text-base-content/50">
                    Soumettez votre contrat de partenariat pour commencer à utiliser la plateforme.
                  </p>
                </div>
                <button
                  onClick={() => setShowForm(true)}
                  className="btn btn-primary rounded-xl px-8 font-bold"
                >
                  Soumettre mon contrat
                </button>
              </div>
            )}

            {/* Create form */}
            {!contract && showForm && (
              <div className="bg-base-100 border border-base-300 rounded-2xl p-6 space-y-5">
                <h2 className="text-base font-black uppercase tracking-tight">Nouveau contrat</h2>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 mb-3">
                    Commission plateforme (%)
                  </p>
                  <div className="flex items-center gap-4">
                    <input
                      type="number" min={1} max={100} value={fee}
                      onChange={e => setFee(Number(e.target.value))}
                      className="input input-bordered w-24 text-2xl font-black text-center rounded-xl"
                    />
                    <div className="flex-1 bg-base-200 rounded-xl p-3 text-sm">
                      <p className="text-xs text-base-content/40 mb-1">Ce que ça signifie</p>
                      <p className="font-medium">
                        Pour <span className="text-primary font-bold">100 TND</span> encaissés,
                        vous reversez <span className="text-error font-bold">{fee} TND</span> et
                        gardez <span className="text-success font-bold">{100 - fee} TND</span>.
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 mb-2">
                    Notes / demandes particulières
                    <span className="ml-2 normal-case font-normal opacity-60">(optionnel)</span>
                  </p>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Ex : demande de clause spécifique, conditions négociées, précisions sur l'activité…"
                    rows={4}
                    className="textarea textarea-bordered w-full rounded-xl text-sm leading-relaxed resize-none"
                  />
                  <p className="text-[10px] opacity-40 mt-1">
                    Ces notes seront visibles par l'administrateur lors de la validation.
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setShowForm(false)}
                    disabled={creating}
                    className="btn btn-ghost flex-1 rounded-xl font-bold"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleCreate}
                    disabled={creating}
                    className="btn btn-primary flex-1 rounded-xl font-bold"
                  >
                    {creating ? <span className="loading loading-spinner loading-sm" /> : 'Soumettre'}
                  </button>
                </div>
              </div>
            )}

            {/* Contract detail */}
            {contract && (() => {
              const fv = contract.platformFeePercent
              const nv = 100 - fv
              return (
                <div className="space-y-3">
                  {/* Status banner */}
                  <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-bold ${s.bg} ${s.color}`}>
                    {s.icon}
                    <span className="uppercase tracking-wide text-xs">{s.label}</span>
                    {contract.status === 'PENDING' && (
                      <span className="ml-auto text-xs font-normal opacity-60">
                        Validation sous 24–48h ouvrables
                      </span>
                    )}
                  </div>

                  {/* Info card */}
                  <div className="bg-base-100 border border-base-300 rounded-2xl overflow-hidden divide-y divide-base-200">

                    {/* Agency */}
                    <div className="flex items-center justify-between px-5 py-4">
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 w-28 shrink-0">Agence</p>
                      <div className="text-right">
                        <p className="font-bold text-sm">{contract.agency?.name}</p>
                        <p className="text-xs opacity-40">{contract.agency?.email}</p>
                      </div>
                    </div>

                    {/* Patente */}
                    {contract.patente && (
                      <div className="flex items-center justify-between px-5 py-4">
                        <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 w-28 shrink-0">Patente</p>
                        <p className="font-mono font-semibold text-sm">{contract.patente}</p>
                      </div>
                    )}

                    {/* Commission */}
                    <div className="flex items-center justify-between px-5 py-4">
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 w-28 shrink-0">Commission</p>
                      <div className="text-right">
                        <p className="text-2xl font-black text-primary">
                          {fv}<span className="text-sm text-base-content/30">%</span>
                        </p>
                        <p className="text-xs opacity-40">
                          Net agence : <span className="text-success font-bold">{nv}%</span>
                        </p>
                      </div>
                    </div>

                    {/* Bar */}
                    <div className="px-5 py-4">
                      <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest opacity-40 mb-2">
                        <span>Plateforme {fv}%</span>
                        <span>Vous {nv}%</span>
                      </div>
                      <div className="w-full h-2 bg-base-200 rounded-full overflow-hidden">
                        <div className="h-2 bg-primary rounded-full transition-all" style={{ width: `${fv}%` }} />
                      </div>
                    </div>

                    {/* Dates */}
                    <div className="flex items-center justify-between px-5 py-4">
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 w-28 shrink-0">Début</p>
                      <p className="font-semibold text-sm">
                        {new Date(contract.startDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                    </div>
                    <div className="flex items-center justify-between px-5 py-4">
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 w-28 shrink-0">Fin</p>
                      <p className="font-semibold text-sm">
                        {contract.endDate
                          ? new Date(contract.endDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
                          : '—'}
                      </p>
                    </div>

                    {/* Agency notes */}
                    <div className="px-5 py-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-[10px] font-bold uppercase tracking-widest opacity-40">
                          Mes notes / demandes
                        </p>
                        {contract.status === 'PENDING' && !editingNotes && (
                          <button
                            onClick={startEditNotes}
                            className="flex items-center gap-1 text-xs text-primary font-bold hover:opacity-70 transition-opacity"
                          >
                            <Pencil size={11} />
                            {contract.notes ? 'Modifier' : 'Ajouter'}
                          </button>
                        )}
                      </div>

                      {editingNotes ? (
                        <div className="space-y-2">
                          <textarea
                            value={draftNotes}
                            onChange={e => setDraftNotes(e.target.value)}
                            placeholder="Décrivez vos demandes particulières, clauses spécifiques, conditions négociées…"
                            rows={5}
                            className="textarea textarea-bordered w-full rounded-xl text-sm leading-relaxed resize-none"
                            autoFocus
                          />
                          <p className="text-[10px] opacity-40">
                            Ces notes sont visibles par l'administrateur.
                            Modifiable uniquement tant que le contrat est en attente.
                          </p>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setEditingNotes(false)}
                              disabled={savingNotes}
                              className="btn btn-ghost btn-sm flex-1 rounded-xl gap-1 font-bold"
                            >
                              <X size={13} /> Annuler
                            </button>
                            <button
                              onClick={handleSaveNotes}
                              disabled={savingNotes}
                              className="btn btn-primary btn-sm flex-1 rounded-xl gap-1 font-bold"
                            >
                              {savingNotes
                                ? <span className="loading loading-spinner loading-xs" />
                                : <><Save size={13} /> Enregistrer</>}
                            </button>
                          </div>
                        </div>
                      ) : contract.notes ? (
                        <p className="text-sm text-base-content/70 leading-relaxed bg-base-200 rounded-xl p-3 whitespace-pre-wrap">
                          {contract.notes}
                        </p>
                      ) : (
                        <p className="text-sm text-base-content/30 italic">
                          {contract.status === 'PENDING'
                            ? 'Aucune note — cliquez sur « Ajouter » pour en saisir une.'
                            : 'Aucune note.'}
                        </p>
                      )}
                    </div>

                    {/* Download */}
                    <div className="px-5 py-4">
                      <button
                        onClick={handleDownload}
                        disabled={downloading}
                        className="btn btn-ghost btn-sm w-full rounded-xl gap-2 font-bold border border-base-300"
                      >
                        {downloading
                          ? <span className="loading loading-spinner loading-xs" />
                          : <><Download size={14} /> Télécharger le contrat PDF</>}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })()}
          </div>
        </div>
      </div>
    </div>
  )
}