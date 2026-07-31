import React, { useEffect, useState, useRef } from 'react';
import { Star, MapPin, ChevronDown, Search } from 'lucide-react';
import countries from 'world-countries';

const COUNTRY_LIST = countries
  .map(c => ({ name: c.name.common, flag: c.flag }))
  .sort((a, b) => a.name.localeCompare(b.name));

export default function InformationsGenerales({ data, update, setIsValid, submitted, nameFieldKey }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [touched, setTouched] = useState({});
  const dropdownRef = useRef(null);
  const nameInputRef = useRef(null);

  const filteredCountries = COUNTRY_LIST.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    if (nameFieldKey > 0) {
      setTouched(prev => ({ ...prev, name: true }));
      setTimeout(() => nameInputRef.current?.focus(), 50);
    }
  }, [nameFieldKey]);

  useEffect(() => {
    const isValid =
      data.name?.trim() &&
      data.country?.trim() &&
      data.city?.trim() &&
      data.address?.trim() &&
      data.capacity &&
      data.stars > 0 &&
      data.environment !== "";

    setIsValid(!!isValid);

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [data, setIsValid]);

  const handleBlur = (field) => setTouched(prev => ({ ...prev, [field]: true }));

  const getFieldClass = (field, value) => {
    const isError = (touched[field] || submitted) && (!value || value === "");
    return `input input-bordered w-full bg-base-100 transition-all ${
      isError ? "border-error ring-1 ring-error" : "focus:border-primary"
    }`;
  };

  const selectedCountry = COUNTRY_LIST.find(c => c.name === data.country);

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-2 mb-4">
        <MapPin className="text-primary" size={20} />
        <h2 className="text-xl font-semibold">Informations Générales</h2>
      </header>

      {/* Hotel Name */}
      <div className="form-control">
        <label className="label">
          <span className="label-text font-medium text-gray-700">Nom de l'établissement *</span>
        </label>
        <input
          ref={nameInputRef}
          className={getFieldClass('name', data.name)}
          value={data.name || ''}
          onBlur={() => handleBlur('name')}
          onChange={(e) => update({ name: e.target.value })}
          placeholder="Ex: Royal Mansour"
        />
        {nameFieldKey > 0 && !data.name && (
          <label className="label">
            <span className="label-text-alt text-error">Veuillez saisir un nouveau nom pour l'établissement.</span>
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Country Dropdown */}
        <div className="form-control relative" ref={dropdownRef}>
          <label className="label">
            <span className="label-text font-medium text-gray-700">Pays *</span>
          </label>
          <div
            className={`flex items-center input input-bordered bg-base-100 cursor-pointer gap-2 ${
              (touched.country || submitted) && !data.country ? "border-error ring-1 ring-error" : ""
            }`}
            onClick={() => setIsOpen(!isOpen)}
          >
            {selectedCountry && (
              <span className="text-lg leading-none">{selectedCountry.flag}</span>
            )}
            <span className="flex-grow truncate text-sm">
              {data.country || "Sélectionner un pays..."}
            </span>
            <ChevronDown size={16} className={`opacity-40 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </div>

          {isOpen && (
            <div className="absolute top-[105%] left-0 w-full bg-base-100 border border-base-300 rounded-xl shadow-2xl z-[100] overflow-hidden">
              <div className="p-2 border-b border-base-200 bg-base-50 flex items-center gap-2">
                <Search size={13} className="opacity-40 shrink-0" />
                <input
                  autoFocus
                  className="bg-transparent w-full outline-none text-sm p-1"
                  placeholder="Rechercher un pays..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="max-h-60 overflow-y-auto">
                {filteredCountries.length === 0 ? (
                  <div className="px-4 py-6 text-center text-sm opacity-30 italic">aucun résultat</div>
                ) : filteredCountries.map((c) => (
                  <div
                    key={c.name}
                    className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors text-sm hover:bg-primary hover:text-white ${
                      data.country === c.name ? 'bg-primary/10 font-semibold' : ''
                    }`}
                    onClick={() => {
                      update({ country: c.name });
                      setIsOpen(false);
                      setSearchTerm("");
                      setTouched(prev => ({ ...prev, country: true }));
                    }}
                  >
                    <span className="text-base leading-none">{c.flag}</span>
                    <span>{c.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* City */}
        <div className="form-control">
          <label className="label">
            <span className="label-text font-medium text-gray-700">Ville *</span>
          </label>
          <input
            className={getFieldClass('city', data.city)}
            value={data.city || ''}
            onBlur={() => handleBlur('city')}
            onChange={(e) => update({ city: e.target.value })}
            placeholder="Ex: Tunis"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Address */}
        <div className="form-control">
          <label className="label">
            <span className="label-text font-medium text-gray-700">Adresse *</span>
          </label>
          <input
            className={getFieldClass('address', data.address)}
            value={data.address || ''}
            onBlur={() => handleBlur('address')}
            onChange={(e) => update({ address: e.target.value })}
          />
        </div>
        {/* Capacity */}
        <div className="form-control">
          <label className="label">
            <span className="label-text font-medium text-gray-700">Capacité *</span>
          </label>
          <input
            type="number"
            className={getFieldClass('capacity', data.capacity)}
            value={data.capacity || ''}
            onBlur={() => handleBlur('capacity')}
            onChange={(e) => update({ capacity: Number(e.target.value) })}
          />
        </div>
      </div>

      {/* Environment */}
      <div className="form-control">
        <label className="label">
          <span className="label-text font-medium text-gray-700">Environnement *</span>
        </label>
        <select
          className={`select select-bordered w-full font-normal ${
            (touched.environment || submitted) && !data.environment ? "border-error ring-1 ring-error" : ""
          }`}
          value={data.environment || ""}
          onBlur={() => handleBlur('environment')}
          onChange={(e) => update({ environment: e.target.value })}
        >
          <option value="">Sélectionner...</option>
          <option value="CITY">Ville</option>
          <option value="BEACH">Plage</option>
          <option value="MOUNTAIN">Montagne</option>
          <option value="DESERT">Désert</option>
          <option value="RURAL">Rural</option>
        </select>
      </div>

      {/* CATEGORY - Stars */}
      <div>
        <label className="label pt-0">
          <span className="label-text font-medium text-gray-700">Catégorie *</span>
        </label>
        <div className="flex flex-wrap gap-3">
          {[1, 2, 3, 4, 5].map((star) => {
            const selected = Number(data.stars) === star;
            return (
              <label
                key={star}
                className={`cursor-pointer p-3 rounded-xl border flex items-center gap-1 transition-all ${
                  selected ? 'bg-yellow-400 border-yellow-400' : 'border-gray-300 hover:bg-base-200'
                }`}
              >
                <input type="radio" name="stars" checked={selected} onChange={() => update({ stars: star })} className="hidden" />
                {[...Array(star)].map((_, i) => (
                  <Star key={i} size={18} className={selected ? 'fill-black text-black' : 'text-gray-400'} />
                ))}
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}