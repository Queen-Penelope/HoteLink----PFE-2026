import React from 'react'
import { Plus, Minus, Mountain } from 'lucide-react'

const TYPES = ["Double", "Simple", "Triple", "Twin", "Suite", "Studio", "Appartement", "Chambre Familiale"];
const VIEWS = ["Vue sur la mer", "Vue sur la piscine", "Vue sur le jardin", "Vue sur la ville", "Vue sur la montagne"];

function Hebergements({ data, setData, onNext }) {

  const updateBeds = (type, inc) => {
    const newBeds = {
      ...data.beds,
      [type]: Math.max(0, (data.beds[type] || 0) + inc)
    };

    const newCap =
      (newBeds.simple * 1) +
      (newBeds.double * 2) +
      (newBeds.king * 2) +
      (newBeds.grandKing * 2);

    setData({
      ...data,
      beds: newBeds,
      capacity: newCap || 1
    });
  };

  // FIXED: Now saves to 'data.view' (or 'data.views' if multiple) 
  // and NOT into 'data.equipments'
  const toggleView = (v) => {
    const current = data.views || []; // Use 'views' key specifically
    const updated = current.includes(v)
      ? current.filter(i => i !== v)
      : [...current, v];

    setData({ ...data, views: updated });
  };

  return (
    /* max-w-4xl makes it wider and more professional */
    <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in duration-300">

      {/* STACKED TOP SECTION (Labels on top, items below) */}
      <div className="space-y-6">
        <div className="form-control w-full">
          <label className="mb-2 px-1">
            <span className="text-[10px] font-black uppercase tracking-widest opacity-40">type d'hébergement</span>
          </label>
          <select
            value={data.type}
            onChange={(e) => setData({ ...data, type: e.target.value })}
            className="select select-bordered bg-base-100 rounded-[20px] h-14 font-black border-2 focus:border-primary w-full"
          >
            {TYPES.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div className="form-control w-full">
          <label className="mb-2 px-1">
            <span className="text-[10px] font-black uppercase tracking-widest opacity-40">nombre de chambres</span>
          </label>
          <div className="flex items-center justify-between bg-base-100 border-2 border-base-200 h-14 px-8 rounded-[20px] w-full shadow-sm">
            <button
              type="button"
              onClick={() => setData({ ...data, count: Math.max(1, data.count - 1) })}
              className="hover:text-primary transition-all"
            >
              <Minus size={20} />
            </button>
            <span className="font-black text-xl">{data.count}</span>
            <button
              type="button"
              onClick={() => setData({ ...data, count: data.count + 1 })}
              className="hover:text-primary transition-all"
            >
              <Plus size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* BED CONFIG (Wider Grid) */}
      <div className="space-y-4">
        <label className="text-[10px] font-black uppercase tracking-widest opacity-40 px-1">configuration des lits</label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {['simple', 'double', 'king', 'grandKing'].map(b => (
            <div key={b} className="flex items-center justify-between p-5 bg-base-50 border border-base-200 rounded-[22px]">
              <span className="font-black text-[10px] uppercase opacity-60">{b} size</span>
              <div className="flex items-center gap-4">
                <button type="button" onClick={() => updateBeds(b, -1)} className="btn btn-ghost btn-xs btn-circle bg-white border shadow-sm"><Minus size={12}/></button>
                <span className="font-black text-xs w-4 text-center">{data.beds[b] || 0}</span>
                <button type="button" onClick={() => updateBeds(b, 1)} className="btn btn-ghost btn-xs btn-circle bg-white border shadow-sm"><Plus size={12}/></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* PANORAMA (FIXED STATE KEY) */}
      <div className="space-y-4">
        <label className="text-[10px] font-black uppercase tracking-widest opacity-40 px-1 flex items-center gap-2">
          <Mountain size={14} /> vue & panorama
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-base-200/30 p-6 rounded-[35px] border border-base-200">
          {VIEWS.map(v => (
            <label
              key={v}
              className={`flex items-center justify-between p-4 rounded-2xl cursor-pointer transition-all ${
                data.views?.includes(v) ? 'bg-white shadow-md' : 'hover:bg-white/50'
              }`}
            >
              <span className={`text-[11px] font-black uppercase tracking-tight ${data.views?.includes(v) ? 'text-primary' : 'opacity-40'}`}>
                {v}
              </span>
              <input
                type="checkbox"
                checked={data.views?.includes(v) || false}
                onChange={() => toggleView(v)}
                className="checkbox checkbox-primary checkbox-sm border-2 rounded-md"
              />
            </label>
          ))}
        </div>
      </div>

      <button
        onClick={onNext}
        className="btn btn-primary w-full h-16 rounded-[25px] font-black uppercase text-xs tracking-[0.3em] shadow-2xl shadow-primary/30 border-none"
      >
        continuer
      </button>

    </div>
  )
}

export default Hebergements;