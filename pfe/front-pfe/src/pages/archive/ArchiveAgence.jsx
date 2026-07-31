import React, { useEffect, useState } from 'react'
import SidebarAgence from '../../components/SidebarAgence'
import Navbar from '../../components/Navbar'
import api from '../../api/api'
import toast from 'react-hot-toast'
import { Trash2, RotateCcw } from 'lucide-react'

function HotelsArchive() {
  const [hotels, setHotels] = useState([])

  const fetchArchived = async () => {
    try {
      const res = await api.get('/hotels/archived/all')
      setHotels(res.data)
    } catch {
      toast.error('Erreur chargement des archives')
    }
  }

  const handleRestore = async (id) => {
    try {
      await api.patch(`/hotels/${id}/archive`)
      toast.success('Hôtel restauré')
      fetchArchived()
    } catch {
      toast.error('Erreur lors de la restauration')
    }
  }

  const handleDeletePermanent = (id) => {
    toast((t) => (
      <div className="flex flex-col gap-2 p-1 text-sm">
        <span className="font-bold text-red-500 lowercase">supprimer définitivement ?</span>
        <div className="flex justify-end gap-2">
          <button
            className="btn btn-xs btn-error text-white lowercase px-4"
            onClick={async () => {
              toast.dismiss(t.id)
              try {
                await api.delete(`/hotels/${id}`)
                toast.success('Supprimé')
                fetchArchived()
              } catch { toast.error('Erreur') }
            }}
          >oui</button>
          <button className="btn btn-xs lowercase px-4" onClick={() => toast.dismiss(t.id)}>non</button>
        </div>
      </div>
    ))
  }

  useEffect(() => { fetchArchived() }, [])

  return (
    <div className="bg-base-100 rounded-3xl shadow-sm border border-base-300 overflow-hidden">
      <table className="table w-full">
        <thead>
          <tr className="bg-base-200/50 text-[10px] uppercase tracking-widest opacity-50 border-b border-base-300">
            <th className="py-5 pl-8">Hôtel</th>
            <th>Stars</th>
            <th>Pays</th>
            <th>Adresse</th>
            <th>Capacité</th>
            <th>Env.</th>
            <th className="text-right pr-8">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-base-200">
          {hotels.length === 0 ? (
            <tr><td colSpan="7" className="text-center py-20 opacity-30 italic">votre corbeille est vide</td></tr>
          ) : (
            hotels.map((h) => (
              <tr key={h.id} className="hover:bg-base-50/50 transition-colors">
                <td className="pl-8 py-4 font-bold text-sm tracking-tight">{h.name}</td>
                <td className="text-sm text-primary font-medium">{h.stars}★</td>
                <td className="text-sm opacity-70">{h.country}</td>
                <td className="text-sm opacity-50 truncate max-w-[120px]">{h.address}</td>
                <td className="text-sm opacity-70">{h.capacity}</td>
                <td className="text-[10px] font-bold opacity-30 italic lowercase">{h.environment}</td>
                <td className="pr-8">
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => handleRestore(h.id)}
                      className="btn btn-xs btn-ghost border-base-300 hover:btn-success hover:text-white px-3 lowercase"
                    >
                      <RotateCcw size={12} className="mr-1" /> restaurer
                    </button>
                    <button
                      onClick={() => handleDeletePermanent(h.id)}
                      className="btn btn-xs btn-ghost border-base-300 hover:btn-error hover:text-white px-3 text-error"
                    >
                      <Trash2 size={12} className="mr-1" /> supprimer
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

function ArchiveAgence() {
  return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <SidebarAgence />
        <div className="flex-1 ml-64 p-10">
          <div className="max-w-5xl mx-auto space-y-8">

            <div className="flex items-end justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest opacity-30 mb-1">
                  Agence
                </p>
                <h1 className="text-4xl font-black uppercase italic tracking-tighter">
                  Archives
                </h1>
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest opacity-20">
                Données archivées
              </span>
            </div>

            <HotelsArchive />

          </div>
        </div>
      </div>
    </div>
  )
}

export default ArchiveAgence