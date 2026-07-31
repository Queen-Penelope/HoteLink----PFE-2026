import React, { useEffect, useState, useCallback } from 'react'
import Sidebar from '../components/Sidebar'
import Navbar from '../components/Navbar'
import { ScrollText, Download, Trash2, FileText, Loader2, X, ZoomIn } from 'lucide-react'
import api from '../api/api'

// ─── PDF Viewer Overlay ───────────────────────────────────────────────────────
function PdfViewer({ report, onClose }) {
  const [blobUrl, setBlobUrl] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(false)

  useEffect(() => {
    let url = null
    api.get(`/dashboard/reports/${report.id}/download`, { responseType: 'blob' })
      .then(res => {
        url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
        setBlobUrl(url)
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false))

    return () => { if (url) URL.revokeObjectURL(url) }
  }, [report.id])

  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const handleDownload = () => {
    if (!blobUrl) return
    const a = document.createElement('a')
    a.href = blobUrl
    a.download = report.filename
    a.click()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 py-3 bg-base-100/10 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
            <FileText size={15} className="text-primary" />
          </div>
          <div>
            <p className="text-sm font-bold text-white leading-none">{report.filename}</p>
            <p className="text-[11px] text-white/40 mt-0.5">Rapport administrateur · PDF</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            className="btn btn-sm btn-ghost rounded-xl gap-2 text-white/70 hover:text-white hover:bg-white/10"
            onClick={handleDownload}
            disabled={!blobUrl}
          >
            <Download size={14} />
            <span className="text-xs font-bold hidden sm:inline">Télécharger</span>
          </button>
          <button
            className="btn btn-sm btn-ghost btn-circle text-white/60 hover:text-white hover:bg-white/10"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* PDF area */}
      <div className="flex-1 flex items-center justify-center p-4 min-h-0">
        {loading && (
          <div className="flex flex-col items-center gap-3 text-white/40">
            <span className="loading loading-spinner loading-lg text-primary" />
            <p className="text-sm">Chargement du rapport…</p>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center gap-3 text-white/40">
            <ScrollText size={40} className="opacity-30" />
            <p className="text-sm">Impossible de charger le rapport.</p>
          </div>
        )}

        {blobUrl && !error && (
          <iframe
            src={blobUrl}
            title={report.filename}
            className="w-full h-full rounded-2xl shadow-2xl"
            style={{ maxWidth: 900, border: 'none', background: 'white' }}
          />
        )}
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
function ReportsAdmin() {
  const [reports, setReports]             = useState([])
  const [loading, setLoading]             = useState(true)
  const [downloading, setDownloading]     = useState(null)
  const [deleting, setDeleting]           = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [viewing, setViewing]             = useState(null)

  const fetchReports = () => {
    setLoading(true)
    api.get('/dashboard/reports')
      .then(res => setReports(res.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchReports() }, [])

  const handleDownload = async (report, e) => {
    e.stopPropagation()
    try {
      setDownloading(report.id)
      const res = await api.get(`/dashboard/reports/${report.id}/download`, {
        responseType: 'blob',
      })
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = report.filename
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      alert('Erreur lors du téléchargement')
    } finally {
      setDownloading(null)
    }
  }

  const handleDelete = async (id, e) => {
    e.stopPropagation()
    try {
      setDeleting(id)
      await api.delete(`/dashboard/reports/${id}`)
      setReports(prev => prev.filter(r => r.id !== id))
    } catch {
      alert('Erreur lors de la suppression')
    } finally {
      setDeleting(null)
      setConfirmDelete(null)
    }
  }

  const handleCloseViewer = useCallback(() => setViewing(null), [])

  const formatDate = (iso) =>
    new Date(iso).toLocaleDateString('fr-FR', {
      day: '2-digit', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })

  return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />

        <div className="flex-1 ml-64 p-10">
          <div className="max-w-4xl mx-auto pb-24 space-y-6">

            {/* HEADER */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-40 mb-2">
                Administration
              </p>
              <h1 className="text-4xl font-black uppercase tracking-tighter italic">
                Rapports <span className="text-primary">Archivés</span>
              </h1>
              <p className="text-sm opacity-40 mt-2">
                Cliquez sur un rapport pour le consulter directement.
              </p>
            </div>

            {/* CONTENT */}
            {loading ? (
              <div className="flex items-center justify-center py-24">
                <span className="loading loading-spinner loading-lg text-primary" />
              </div>
            ) : reports.length === 0 ? (
              <div className="bg-base-100 rounded-3xl border border-base-300 flex flex-col items-center justify-center py-24 gap-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <ScrollText size={28} className="text-primary opacity-50" />
                </div>
                <p className="font-bold text-base opacity-50">Aucun rapport archivé</p>
                <p className="text-sm opacity-30 text-center max-w-xs">
                  Générez votre premier rapport depuis le tableau de bord — il apparaîtra ici automatiquement.
                </p>
              </div>
            ) : (
              <div className="bg-base-100 rounded-3xl border border-base-300 overflow-hidden">

                {/* Table header */}
                <div className="grid grid-cols-[1fr_auto_auto] gap-4 px-6 py-4 border-b border-base-200 bg-base-200/40">
                  <span className="text-xs font-black uppercase tracking-widest opacity-40">Rapport</span>
                  <span className="text-xs font-black uppercase tracking-widest opacity-40 text-right">Date</span>
                  <span className="text-xs font-black uppercase tracking-widest opacity-40 text-right">Actions</span>
                </div>

                {/* Rows */}
                <div className="divide-y divide-base-200/60">
                  {reports.map((report) => (
                    <div
                      key={report.id}
                      className="grid grid-cols-[1fr_auto_auto] gap-4 items-center px-6 py-4 hover:bg-base-200/40 transition-colors cursor-pointer group"
                      onClick={() => setViewing(report)}
                    >
                      {/* File info */}
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                          <FileText size={18} className="text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm truncate group-hover:text-primary transition-colors">
                            {report.filename}
                          </p>
                          <p className="text-xs opacity-40 mt-0.5 flex items-center gap-1">
                            <ZoomIn size={11} />
                            Cliquer pour consulter
                          </p>
                        </div>
                      </div>

                      {/* Date */}
                      <p className="text-xs opacity-50 whitespace-nowrap text-right">
                        {formatDate(report.createdAt)}
                      </p>

                      {/* Actions */}
                      <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                        <button
                          className="btn btn-sm btn-ghost rounded-xl gap-1.5 text-primary hover:bg-primary/10"
                          disabled={downloading === report.id}
                          onClick={(e) => handleDownload(report, e)}
                          title="Télécharger"
                        >
                          {downloading === report.id
                            ? <Loader2 size={15} className="animate-spin" />
                            : <Download size={15} />
                          }
                          <span className="hidden sm:inline text-xs font-bold">
                            {downloading === report.id ? 'Chargement…' : 'Télécharger'}
                          </span>
                        </button>

                        {confirmDelete === report.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              className="btn btn-sm btn-error rounded-xl text-xs font-bold"
                              disabled={deleting === report.id}
                              onClick={(e) => handleDelete(report.id, e)}
                            >
                              {deleting === report.id
                                ? <Loader2 size={13} className="animate-spin" />
                                : 'Confirmer'
                              }
                            </button>
                            <button
                              className="btn btn-sm btn-ghost rounded-xl text-xs"
                              onClick={(e) => { e.stopPropagation(); setConfirmDelete(null) }}
                            >
                              Annuler
                            </button>
                          </div>
                        ) : (
                          <button
                            className="btn btn-sm btn-ghost rounded-xl text-error hover:bg-error/10"
                            onClick={(e) => { e.stopPropagation(); setConfirmDelete(report.id) }}
                            title="Supprimer"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Footer count */}
                <div className="px-6 py-3 border-t border-base-200 bg-base-200/20">
                  <p className="text-xs opacity-30 font-bold">
                    {reports.length} rapport{reports.length > 1 ? 's' : ''} archivé{reports.length > 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* PDF Viewer */}
      {viewing && (
        <PdfViewer report={viewing} onClose={handleCloseViewer} />
      )}
    </div>
  )
}

export default ReportsAdmin