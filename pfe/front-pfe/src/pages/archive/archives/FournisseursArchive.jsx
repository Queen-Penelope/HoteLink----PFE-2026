import React, { useState, useEffect } from 'react';
import { Loader2, RotateCcw, Trash2 } from 'lucide-react';
import api from '../../../api/api';
import toast from 'react-hot-toast';

function FournisseursArchive() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchArchived = async () => {
    try {
      const res = await api.get('/admin/supliers');
      setSuppliers(res.data.filter(s => s.status === 'ARCHIVED'));
    } catch (err) {
      toast.error('Erreur chargement des archives');
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (id) => {
    try {
      await api.patch(`/admin/supliers/${id}/status`);
      toast.success('Fournisseur restauré');
      setSuppliers(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      toast.error('Erreur lors de la restauration');
    }
  };

  const handleDelete = (id, name) => {
    toast((t) => (
      <div className="flex flex-col gap-2 p-1 text-sm">
        <span className="font-bold text-red-500 lowercase">supprimer définitivement ?</span>
        <div className="flex justify-end gap-2">
          <button
            className="btn btn-xs btn-error text-white lowercase px-4"
            onClick={async () => {
              toast.dismiss(t.id);
              try {
                await api.delete(`/admin/supliers/${id}`);
                toast.success(`${name} supprimé`);
                setSuppliers(prev => prev.filter(s => s.id !== id));
              } catch (err) {
                toast.error('Erreur suppression');
              }
            }}
          >
            oui
          </button>
          <button
            className="btn btn-xs lowercase px-4"
            onClick={() => toast.dismiss(t.id)}
          >
            non
          </button>
        </div>
      </div>
    ));
  };

  useEffect(() => { fetchArchived(); }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="animate-spin text-primary" size={28} />
      </div>
    );
  }

  return (
    <div className="bg-base-100 rounded-3xl shadow-sm border border-base-300 overflow-hidden">
      <table className="table w-full">
        <thead>
          <tr className="bg-base-200/50 text-[10px] uppercase tracking-widest opacity-50 border-b border-base-300">
            <th className="py-5 pl-8">Fournisseur</th>
            <th>Code</th>
            <th>Hôtels</th>
            <th>Imports</th>
            <th className="text-right pr-8">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-base-200">
          {suppliers.length === 0 ? (
            <tr>
              <td colSpan="5" className="text-center py-20 opacity-30 italic">
                votre corbeille est vide
              </td>
            </tr>
          ) : (
            suppliers.map(s => (
              <tr key={s.id} className="hover:bg-base-50/50 transition-colors">
                <td className="pl-8 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-base-200 flex items-center justify-center font-black italic text-sm opacity-40">
                      {s.name[0]}
                    </div>
                    <span className="font-bold text-sm tracking-tight opacity-50">{s.name}</span>
                  </div>
                </td>
                <td className="font-mono text-xs opacity-30 uppercase">{s.code}</td>
                <td className="text-sm opacity-70">{s._count?.hotels ?? 0}</td>
                <td className="text-sm opacity-70">{s._count?.imports ?? 0}</td>
                <td className="pr-8">
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => handleRestore(s.id)}
                      className="btn btn-xs btn-ghost border-base-300 hover:btn-success hover:text-white px-3 lowercase"
                    >
                      <RotateCcw size={12} className="mr-1" /> restaurer
                    </button>
                    <button
                      onClick={() => handleDelete(s.id, s.name)}
                      className="btn btn-xs btn-ghost border-base-300 hover:btn-error hover:text-white px-3 text-error lowercase"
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
  );
}

export default FournisseursArchive;