import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ChevronLeft, Database, MapPin,
  Loader2, BedDouble, ChevronRight,
} from 'lucide-react';
import api from '../../api/api';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import UploadInSupplier from '../UploadInSupplier';
import toast from 'react-hot-toast';

function SupplierDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState({
    hotels: [],
    totalHotels: 0,
    supplierName: '',
  });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const limit = 10;

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/supliers/${id}`, {
        params: { page, limit },
      });

      setData({
        hotels: res.data.hotels || [],
        totalHotels: res.data.totalHotels || 0,
        supplierName: res.data.supplierName || res.data.name || 'Fournisseur',
      });
    } catch (err) {
      console.error('Erreur de chargement :', err);
      toast.error("Impossible de charger l'inventaire");
    } finally {
      setLoading(false);
    }
  }, [id, page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalPages = Math.ceil(data.totalHotels / limit) || 1;

  if (loading && page === 1) {
    return (
      <div className="h-screen flex items-center justify-center bg-base-200">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-200">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />
        <div className="flex-1 ml-64 p-8">
          <div className="max-w-5xl mx-auto space-y-6">

            {/* TOP BAR */}
            <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-base-300">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => navigate(-1)}
                  className="btn btn-circle btn-ghost btn-sm border border-base-300"
                >
                  <ChevronLeft size={20} />
                </button>
                <h1 className="text-xl font-black uppercase italic tracking-tighter">
                  {data.supplierName}
                </h1>
              </div>

              <UploadInSupplier
                supplierId={id}
                onUploadSuccess={() => {
                  setPage(1);
                  fetchData();
                }}
              />
            </div>

            {/* INVENTORY CARD */}
            <div className="bg-primary text-primary-content p-6 rounded-[24px] shadow-md w-fit min-w-[200px]">
              <div className="flex items-center gap-2 mb-2 opacity-70">
                <Database size={16} />
                <span className="text-[10px] font-black uppercase tracking-widest">
                  Taille de l'inventaire
                </span>
              </div>
              <h2 className="text-3xl font-black italic">
                {data.totalHotels.toLocaleString('fr-FR')}
              </h2>
            </div>

            {/* TABLE */}
            <div className="bg-white rounded-[30px] border border-base-300 overflow-hidden shadow-sm">
              <div className="p-5 border-b border-base-100 flex justify-between items-center bg-base-50/50">
                <span className="text-[10px] font-black uppercase opacity-40 tracking-widest">
                  Enregistrements nettoyés — cliquez pour voir les chambres
                </span>

                <div className="join">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="join-item btn btn-xs btn-outline"
                  >«</button>
                  <button className="join-item btn btn-xs btn-outline no-animation font-black">
                    {page} / {totalPages}
                  </button>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="join-item btn btn-xs btn-outline"
                  >»</button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="table w-full">
                  <thead>
                    <tr className="text-[10px] uppercase font-black opacity-30">
                      <th className="pl-8">Nom de l'hôtel</th>
                      <th>Localisation</th>
                      <th>UID système</th>
                      <th className="text-right pr-8">Chambres</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs font-bold">
                    {data.hotels.length > 0 ? (
                      data.hotels.map((h) => (
                        <tr
                          key={h.id}
                          onClick={() => navigate(`/admin/suppliers/${id}/hotels/${h.id}`)}
                          className="hover:bg-base-50/60 border-b border-base-100 last:border-0 cursor-pointer transition-colors group"
                        >
                          <td className="pl-8 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-black italic text-xs shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                                {h.name?.[0]?.toUpperCase() ?? '?'}
                              </div>
                              <span className="uppercase font-black">{h.name}</span>
                            </div>
                          </td>
                          <td className="opacity-50 flex items-center gap-1 py-4">
                            <MapPin size={12} /> {h.cityId || 'N/A'}
                          </td>
                          <td className="font-mono opacity-30 italic">{h.uid || '—'}</td>
                          <td className="text-right pr-8">
                            <div className="flex items-center justify-end gap-2 text-primary opacity-60 group-hover:opacity-100 transition-opacity">
                              <BedDouble size={14} />
                              <ChevronRight size={14} />
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="text-center py-20 opacity-30 italic">
                          Aucun enregistrement trouvé pour ce fournisseur.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

export default SupplierDetails;