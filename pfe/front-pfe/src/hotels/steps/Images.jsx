import React, { useEffect } from 'react';
import { Camera, Trash2, AlertCircle, Image as ImageIcon } from 'lucide-react';

// Stores File objects in data.images — NOT base64 strings.
// Preview uses URL.createObjectURL which is instant and free.
// The parent submit handler will send them as multipart/form-data.

export default function Images({ data, update, setIsValid }) {

  useEffect(() => {
    if (typeof setIsValid === 'function') setIsValid((data.images?.length ?? 0) >= 6);
  }, [data.images, setIsValid]);

  // Clean up object URLs when component unmounts to avoid memory leaks
  useEffect(() => {
    return () => {
      data.images?.forEach(img => {
        if (img._objectUrl) URL.revokeObjectURL(img._objectUrl);
      });
    };
  }, []);

  const handleFile = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    const newImages = files.map(file => {
      // Attach a preview URL directly on the File object
      file._objectUrl = URL.createObjectURL(file);
      return file;
    });

    update({ images: [...(data.images || []), ...newImages] });
    e.target.value = ''; // reset so same file can be re-added if removed
  };

  const removeImage = (index) => {
    const img = data.images[index];
    if (img?._objectUrl) URL.revokeObjectURL(img._objectUrl);
    update({ images: data.images.filter((_, i) => i !== index) });
  };

  const isInvalid = (data.images?.length ?? 0) < 6;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold text-gray-900">Photos de votre établissement</h2>
        <p className="text-sm text-gray-500">
          Téléchargez au moins 6 photos. Plus vous en ajoutez, plus vous avez de chances d'obtenir des réservations.
        </p>
      </div>

      {/* Dropzone */}
      <div className="relative">
        <label className={`flex flex-col items-center justify-center w-full min-h-[200px] border-2 border-dashed rounded-2xl cursor-pointer transition-all ${
          isInvalid ? 'border-blue-200 bg-blue-50/30' : 'border-gray-200 bg-gray-50'
        } hover:bg-blue-50 hover:border-blue-400 group`}>
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <div className="p-4 bg-white rounded-full shadow-sm mb-3 group-hover:scale-110 transition-transform">
              <Camera size={32} className="text-blue-600" />
            </div>
            <p className="mb-2 text-sm text-gray-700 font-bold">Cliquez pour ajouter des photos</p>
            <p className="text-xs text-gray-400 font-medium">PNG, JPG ou JPEG (Plusieurs fichiers autorisés)</p>
          </div>
          <input type="file" multiple accept="image/*" onChange={handleFile} hidden />
        </label>
      </div>

      {/* Count + validation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ImageIcon size={18} className={isInvalid ? 'text-gray-400' : 'text-blue-600'} />
          <span className={`text-sm font-bold ${isInvalid ? 'text-gray-500' : 'text-blue-600'}`}>
            {data.images?.length ?? 0} photo{(data.images?.length ?? 0) > 1 ? 's' : ''} ajoutée{(data.images?.length ?? 0) > 1 ? 's' : ''}
          </span>
        </div>
        {isInvalid && (
          <div className="flex items-center gap-2 text-red-500 text-[11px] font-black uppercase tracking-wider">
            <AlertCircle size={14} />
            <span>Encore {6 - (data.images?.length ?? 0)} photos manquantes</span>
          </div>
        )}
      </div>

      {/* Preview grid — src is a blob: URL, displays instantly with no encoding */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {data.images?.map((file, i) => (
          <div key={i} className="relative aspect-video rounded-xl overflow-hidden shadow-sm group border border-gray-100">
            <img
              src={file._objectUrl}
              className="w-full h-full object-cover"
              alt={`Upload ${i + 1}`}
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <button
                type="button"
                onClick={() => removeImage(i)}
                className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-lg"
              >
                <Trash2 size={18} />
              </button>
            </div>
            <div className="absolute top-2 left-2 bg-black/50 text-white text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-sm">
              {i + 1}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}