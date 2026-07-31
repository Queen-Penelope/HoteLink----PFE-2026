import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ChevronLeft, BedDouble, Trash2,
  Loader2, Users, Wallet, Hotel,
} from 'lucide-react';
import api from '../../api/api';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import toast from 'react-hot-toast';

function toArray(value) {
  if (Array.isArray(value)) return value.map(s => typeof s === 'string' ? s.replace(/"/g, '').trim() : s);
  if (!value || typeof value !== 'string') return [];
  // Try standard JSON first (clean data)
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.map(item => typeof item === 'string' ? item.replace(/"/g, '').trim() : item);
    }
  } catch {}
  // Fallback: extract content between double-double-quotes: ""WiFi""
  const matches = value.match(/""([^"]+)""/g);
  if (matches && matches.length > 0) {
    return matches.map(m => m.replace(/""/g, '').trim()).filter(Boolean);
  }
  // Last resort: strip all quotes and brackets, split by comma
  return value.replace(/[\[\]"]/g, '').split(',').map(s => s.trim()).filter(Boolean);
}

function RoomTypeBadge({ type }) {
  const map = {
    double: 'bg-blue-50 text-blue-700 border border-blue-200',
    deluxe: 'bg-purple-50 text-purple-700 border border-purple-200',
    suite:  'bg-amber-50 text-amber-700 border border-amber-200',
    single: 'bg-green-50 text-green-700 border border-green-200',
    twin:   'bg-teal-50 text-teal-700 border border-teal-200',
    family: 'bg-rose-50 text-rose-700 border border-rose-200',
  };
  const cls = map[type?.toLowerCase()] || 'bg-gray-50 text-gray-600 border border-gray-200';
  return (
    <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-semibold tracking-wider ${cls}`}>
      {type || 'N/A'}
    </span>
  );
}

function BedTag({ label }) {
  return (
    <span className="px-2.5 py-1 rounded-md bg-gray-100 text-gray-600 text-[11px] font-medium border border-gray-200">
      {label}
    </span>
  );
}

function EquipTag({ label }) {
  return (
    <span className="px-2.5 py-1 rounded-md bg-purple-50 text-purple-700 text-[11px] font-medium">
      {label}
    </span>
  );
}

export default function SupplierHotelRooms() {
  const { supplierId, hotelId } = useParams();
  const navigate = useNavigate();

  const [rooms, setRooms]           = useState([]);
  const [hotelName, setHotelName]   = useState('');
  const [hotelPhoto, setHotelPhoto] = useState(null);
  const [loading, setLoading]       = useState(true);

  const fetchRooms = useCallback(async () => {
    if (!hotelId) return;
    try {
      setLoading(true);
      const res = await api.get(`/admin/supliers/${supplierId}/hotels/${hotelId}/rooms`);
      setRooms(res.data.rooms || []);
      setHotelName(res.data.hotelName || 'Hôtel');
      setHotelPhoto(res.data.hotelPhoto || null);
    } catch (err) {
      console.error(err);
      toast.error('Impossible de charger les chambres');
    } finally {
      setLoading(false);
    }
  }, [hotelId]);

  useEffect(() => { fetchRooms(); }, [fetchRooms]);

  const handleDelete = (roomId) => {
    toast((t) => (
      <div className="flex flex-col gap-4">
        <p className="font-semibold text-gray-800">Supprimer cette chambre ?</p>
        <div className="flex justify-end gap-2">
          <button onClick={() => toast.dismiss(t.id)} className="btn btn-sm">Annuler</button>
          <button
            onClick={async () => {
              toast.dismiss(t.id);
              try {
                await api.delete(`/admin/supliers/rooms/${roomId}`);
                setRooms((prev) => prev.filter((r) => r.id !== roomId));
                toast.success('Chambre supprimée');
              } catch {
                toast.error('Erreur lors de la suppression');
              }
            }}
            className="btn btn-sm btn-error text-white"
          >Supprimer</button>
        </div>
      </div>
    ), { duration: Infinity });
  };

  return (
    <div className="min-h-screen bg-base-200">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />
        <div className="flex-1 ml-64 p-8">

          {/* HEADER */}
          <div className="mb-8 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(`/admin/suppliers/${supplierId}`)}
                className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition"
              >
                <ChevronLeft size={18} />
              </button>
              <div className="flex items-center gap-4">
                {hotelPhoto && (
                  <img
                    src={hotelPhoto}
                    alt={hotelName}
                    className="w-14 h-14 rounded-xl object-cover border border-gray-200"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                )}
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Hotel size={15} className="text-primary" />
                    <p className="uppercase tracking-[0.2em] text-[10px] font-bold text-primary">
                      Hôtel fournisseur
                    </p>
                  </div>
                  <h1 className="text-3xl font-black">
                    Chambres — <span className="text-primary">{hotelName}</span>
                  </h1>
                </div>
              </div>
            </div>
            <div className="bg-primary text-white rounded-2xl px-6 py-3 text-center">
              <p className="text-[10px] uppercase opacity-60 tracking-wider">Total</p>
              <h2 className="text-2xl font-black leading-tight">{rooms.length}</h2>
            </div>
          </div>

          {/* TABLE */}
          <div className="bg-white rounded-2xl overflow-hidden border border-gray-200">
            {loading ? (
              <div className="flex justify-center py-32">
                <Loader2 className="animate-spin text-primary" size={36} />
              </div>
            ) : rooms.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-32 text-gray-400 gap-3">
                <BedDouble size={40} className="opacity-30" />
                <p className="text-sm">Aucune chambre disponible</p>
              </div>
            ) : (
              <table className="w-full border-collapse">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-widest text-gray-400">Chambre</th>
                    <th className="px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-widest text-gray-400">Type</th>
                    <th className="px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-widest text-gray-400">Capacité</th>
                    <th className="px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-widest text-gray-400">Prix</th>
                    <th className="px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-widest text-gray-400">Lits</th>
                    <th className="px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-widest text-gray-400">Équipements</th>
                    <th className="px-6 py-4 text-right text-[11px] font-semibold uppercase tracking-widest text-gray-400">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rooms.map((room) => {
                    const beds  = toArray(room.bedTypes);
                    const equip = toArray(room.equipments);
                    return (
                      <tr key={room.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600 flex-shrink-0">
                              <BedDouble size={20} />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900 text-sm leading-tight">{room.name}</p>
                              <p className="text-[11px] text-gray-400 mt-0.5">{room.uid}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-5"><RoomTypeBadge type={room.type} /></td>
                        <td className="px-4 py-5">
                          <div className="flex items-center gap-1.5 text-sm text-gray-700">
                            <Users size={14} className="text-gray-400" />
                            <span className="font-medium">{room.capacity ?? '—'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-5">
                          <div className="flex items-center gap-1.5">
                            <Wallet size={14} className="text-primary flex-shrink-0" />
                            <div>
                              <p className="font-bold text-primary text-base leading-none">{room.price}</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">{room.currency || 'TND'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-5">
                          <div className="flex flex-wrap gap-1.5">
                            {beds.length > 0
                              ? beds.map((bed, i) => <BedTag key={i} label={bed} />)
                              : <span className="text-gray-300 text-xs">—</span>}
                          </div>
                        </td>
                        <td className="px-4 py-5">
                          <div className="flex flex-wrap gap-1.5 max-w-xs">
                            {equip.length > 0
                              ? equip.map((eq, i) => <EquipTag key={i} label={eq} />)
                              : <span className="text-gray-300 text-xs">—</span>}
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex justify-end">
                            <button
                              onClick={() => handleDelete(room.id)}
                              className="w-9 h-9 rounded-lg border border-gray-200 bg-white text-gray-400 hover:bg-red-50 hover:border-red-200 hover:text-red-500 transition-all flex items-center justify-center"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}