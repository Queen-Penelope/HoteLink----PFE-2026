import React from 'react'
import { UploadCloud, X, Image as ImageIcon, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react'

function ImagesRooms({ data, setData, onNext, onBack }) {
  
  const handleFiles = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setData(prev => ({
          ...prev,
          images: [...prev.images, { name: file.name, url: reader.result }],
          // Keep actual file objects for the backend if needed
          files: [...(prev.files || []), file]
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    setData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
      files: prev.files?.filter((_, i) => i !== index)
    }));
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      
      {/* 01. HEADER & INSTRUCTION */}
      <div className="px-2">
        <h2 className="text-2xl font-black tracking-tighter italic text-primary uppercase">galerie photos</h2>
        <p className="text-[10px] font-bold uppercase opacity-30 tracking-[0.2em] mt-1">ajoutez au moins 3 photos pour un meilleur rendu</p>
      </div>

      {/* 02. UPLOAD ZONE */}
      <label className="relative group border-4 border-dashed rounded-[45px] h-72 flex flex-col items-center justify-center gap-4 bg-base-50 border-base-300 cursor-pointer hover:bg-white hover:border-primary/40 transition-all overflow-hidden">
        <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
        
        <div className="relative z-10 flex flex-col items-center gap-3">
          <div className="p-5 bg-white shadow-xl shadow-primary/10 text-primary rounded-[25px] group-hover:scale-110 transition-transform duration-500">
            <UploadCloud size={32} />
          </div>
          <div className="text-center">
            <p className="text-[11px] font-black uppercase tracking-widest">glissez ou cliquez pour uploader</p>
            <p className="text-[10px] opacity-40 font-bold lowercase mt-1 italic">jpg, png ou webp (max. 5 mo per image)</p>
          </div>
        </div>
        
        <input type="file" multiple className="hidden" onChange={handleFiles} accept="image/*" />
      </label>

      {/* 03. PREVIEW GRID */}
      {data.images.length > 0 && (
        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-[0.2em] opacity-30 px-2 flex items-center gap-2">
            <ImageIcon size={12}/> vos images ({data.images.length})
          </label>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-base-200/50 p-6 rounded-[40px] border border-base-300">
            {data.images.map((img, idx) => (
              <div key={idx} className="relative aspect-square rounded-[25px] overflow-hidden border-2 border-white shadow-md group animate-in zoom-in duration-300">
                <img src={img.url} className="w-full h-full object-cover" alt="room preview" />
                
                {/* Overlay on hover */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button 
                    onClick={() => removeImage(idx)}
                    className="p-2 bg-error text-white rounded-xl hover:scale-110 transition-transform shadow-lg"
                  >
                    <X size={18} strokeWidth={3} />
                  </button>
                </div>

                {/* Principal Badge for the first image */}
                {idx === 0 && (
                  <div className="absolute top-3 left-3 bg-primary text-white text-[8px] font-black uppercase px-3 py-1.5 rounded-full flex items-center gap-1 shadow-lg">
                    <CheckCircle2 size={10} /> principal
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 04. NAVIGATION */}
      <div className="flex gap-4 pt-6 border-t border-base-100">
        <button 
          onClick={onBack} 
          className="btn btn-ghost border-base-300 flex-1 h-16 rounded-[25px] font-black uppercase text-[10px] tracking-widest"
        >
          <ChevronLeft size={16} /> retour
        </button>
        <button 
          disabled={data.images.length === 0}
          onClick={onNext} 
          className="btn btn-primary flex-[2] h-16 rounded-[25px] font-black uppercase text-[10px] tracking-widest shadow-2xl shadow-primary/20 disabled:opacity-30"
        >
          réviser la chambre <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

export default ImagesRooms;