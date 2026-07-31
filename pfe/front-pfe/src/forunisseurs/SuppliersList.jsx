import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Archive, Trash2, Loader2, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import api from '../api/api';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import CreateSupplier from './espace/CreateSupplier';
import toast from 'react-hot-toast';

const PAGE_SIZE = 10;

function SuppliersList() {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState('name');

  const fetchSuppliers = async () => {
    try {
      const res = await api.get('/admin/supliers');
      setSuppliers(res.data.filter(s => s.status === 'ACTIVE'));
    } catch (err) {
      toast.error('Impossible de charger les fournisseurs');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (e, id) => {
    e.stopPropagation();
    try {
      await api.patch(`/admin/supliers/${id}/status`);
      toast.success('Fournisseur archivé');
      fetchSuppliers();
    } catch (err) {
      toast.error("Échec de l'archivage");
    }
  };

  const handleDelete = (e, id, name) => {
    e.stopPropagation();
    toast((t) => (
      <div className="flex flex-col gap-3 py-1">
        <p className="text-sm font-black uppercase tracking-tight">Supprimer {name} ?</p>
        <p className="text-xs opacity-50">Toutes les données associées seront supprimées définitivement.</p>
        <div className="flex gap-2 justify-end">
          <button onClick={() => toast.dismiss(t.id)} className="btn btn-xs btn-ghost rounded-lg">
            Annuler
          </button>
          <button
            onClick={async () => {
              toast.dismiss(t.id);
              try {
                await api.delete(`/admin/supliers/${id}`);
                toast.success(`${name} supprimé`);
                setSuppliers(prev => prev.filter(s => s.id !== id));
              } catch (err) {
                toast.error('Suppression échouée');
              }
            }}
            className="btn btn-xs btn-error rounded-lg text-white"
          >
            Supprimer
          </button>
        </div>
      </div>
    ), { duration: Infinity });
  };

  useEffect(() => { fetchSuppliers(); }, []);

  // Reset to page 1 whenever search changes
  useEffect(() => { setPage(1); }, [searchQuery, searchField]);

  const filteredSuppliers = suppliers.filter(s => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    if (searchField === 'name') return s.name?.toLowerCase().includes(q);
    if (searchField === 'code') return s.code?.toLowerCase().includes(q);
    return true;
  });

  const totalPages = Math.ceil(filteredSuppliers.length / PAGE_SIZE) || 1;
  const paginated = filteredSuppliers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="min-h-screen bg-base-200">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />
        <div className="flex-1 ml-64 p-10">
          <div className="max-w-2xl mx-auto">

            <div className="flex justify-between items-center mb-10">
              <div>
                <h1 className="text-4xl font-black uppercase italic tracking-tighter">
                  Gestion des <span className="text-primary">Fournisseurs</span>
                </h1>
                <p className="text-[10px] opacity-40 uppercase tracking-widest mt-1">
                  Partenaires actifs
                </p>
              </div>
              <button onClick={() => setShowModal(true)} className="btn btn-primary rounded-2xl px-8">
                <Plus size={16} /> Nouveau
              </button>
            </div>

            {/* ── Search bar ── */}
            <div className="flex items-center gap-2 mb-4">
              <div className="flex bg-base-200 rounded-xl p-0.5 shrink-0">
                {['name', 'code'].map(field => (
                  <button
                    key={field}
                    onClick={() => setSearchField(field)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                      searchField === field ? 'bg-white shadow-sm text-primary' : 'text-base-content/40 hover:text-base-content'
                    }`}
                  >
                    {field === 'name' ? 'Nom' : 'Code'}
                  </button>
                ))}
              </div>
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/30 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={searchField === 'name' ? 'Rechercher par nom…' : 'Rechercher par code…'}
                  className="input input-bordered input-sm w-full pl-9 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="bg-white rounded-[30px] border border-base-300 shadow-sm overflow-hidden">
              {loading ? (
                <div className="flex items-center justify-center py-24">
                  <Loader2 className="animate-spin text-primary" size={28} />
                </div>
              ) : filteredSuppliers.length === 0 ? (
                <div className="text-center py-24 opacity-30 italic text-sm">
                  {searchQuery ? 'Aucun résultat trouvé.' : 'Aucun fournisseur actif.'}
                </div>
              ) : (
                <>
                  <div className="overflow-y-auto max-h-[520px]">
                    <table className="table w-full">
                      <thead className="sticky top-0 bg-white z-10">
                        <tr className="text-[10px] font-black uppercase opacity-30 border-b border-base-100">
                          <th className="pl-8 py-4">Fournisseur</th>
                          <th>Code</th>
                          <th className="text-right pr-8">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginated.map(s => (
                          <tr
                            key={s.id}
                            onClick={() => navigate(`/admin/suppliers/${s.id}`)}
                            className="border-b border-base-100 last:border-0 hover:bg-base-50/60 cursor-pointer transition-colors"
                          >
                            <td className="pl-8 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-black italic text-sm flex-shrink-0">
                                  {s.name[0]}
                                </div>
                                <span className="font-black text-sm uppercase tracking-tight">{s.name}</span>
                              </div>
                            </td>
                            <td className="font-mono text-xs opacity-40 uppercase">{s.code}</td>
                            <td className="text-right pr-8">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={(e) => handleToggleStatus(e, s.id)}
                                  className="btn btn-ghost btn-sm btn-circle text-warning hover:bg-warning/10"
                                  title="Archiver"
                                >
                                  <Archive size={15} />
                                </button>
                                <button
                                  onClick={(e) => handleDelete(e, s.id, s.name)}
                                  className="btn btn-ghost btn-sm btn-circle text-error hover:bg-error/10"
                                  title="Supprimer"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between px-8 py-4 border-t border-base-100">
                      <span className="text-[10px] font-black uppercase opacity-30 tracking-widest">
                        {filteredSuppliers.length} fournisseurs
                      </span>
                      <div className="join">
                        <button
                          disabled={page === 1}
                          onClick={() => setPage(p => p - 1)}
                          className="join-item btn btn-xs btn-outline"
                        >
                          <ChevronLeft size={14} />
                        </button>
                        <button className="join-item btn btn-xs btn-outline no-animation font-black">
                          {page} / {totalPages}
                        </button>
                        <button
                          disabled={page >= totalPages}
                          onClick={() => setPage(p => p + 1)}
                          className="join-item btn btn-xs btn-outline"
                        >
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

          </div>
        </div>
      </div>

      <CreateSupplier
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onCreated={fetchSuppliers}
      />
    </div>
  );
}

export default SuppliersList;