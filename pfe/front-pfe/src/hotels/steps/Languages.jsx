import React, { useEffect, useState, useRef } from 'react';
import { Languages as LangIcon, ChevronDown, Check, X } from 'lucide-react';
import { countries } from "countries-list";

// Primary list based on your screenshot
const PRIMARY_LANGUAGES = [
  { id: 'Anglais', label: 'Anglais' },
  { id: 'Espagnol', label: 'Espagnol' },
  { id: 'Français', label: 'Français' },
  { id: 'Italien', label: 'Italien' },
  { id: 'Russe', label: 'Russe' }
];

// Mock list of "Other" languages (In a real app, you'd use a full library)
const OTHER_LANGUAGES_DATA = [
  "Allemand", "Arabe", "Bulgare", "Catalan", "Chinois", "Coréen", "Croate", "Danois", 
  "Finnois", "Grec", "Hindi", "Japonais", "Néerlandais", "Polonais", "Portugais"
].sort();

export default function Languages({ data, update, setIsValid, submitted }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const isValid = data.languages?.length > 0;
    if (typeof setIsValid === 'function') setIsValid(!!isValid);

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowDropdown(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [data.languages, setIsValid]);

  const toggleLanguage = (langId) => {
    const current = data.languages || [];
    const updated = current.includes(langId)
      ? current.filter(id => id !== langId)
      : [...current, langId];
    update({ languages: updated });
  };

  // Filter out languages already in the "Selected" or "Primary" list
  const availableOthers = OTHER_LANGUAGES_DATA.filter(l => !data.languages?.includes(l));

  return (
    <div className="max-w-2xl animate-in fade-in duration-500 space-y-8">
      <h2 className="text-2xl font-bold text-gray-900">
        Quelles langues parle votre personnel ?
      </h2>

      <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm space-y-6">
        {/* Section 1: Primary Selection */}
        <div>
          <p className="text-sm font-bold text-gray-800 mb-4">Sélectionnez les langues</p>
          <div className="space-y-3">
            {PRIMARY_LANGUAGES.map((lang) => (
              <label key={lang.id} className="flex items-center gap-3 cursor-pointer group w-fit">
                <div className="relative flex items-center">
                  <input
                    type="checkbox"
                    className="peer appearance-none w-5 h-5 border-2 border-gray-300 rounded checked:bg-blue-600 checked:border-blue-600 transition-all"
                    checked={data.languages?.includes(lang.id)}
                    onChange={() => toggleLanguage(lang.id)}
                  />
                  <Check className="absolute w-3.5 h-3.5 text-white opacity-0 peer-checked:opacity-100 left-0.5 transition-opacity" strokeWidth={4} />
                </div>
                <span className="text-sm text-gray-700 group-hover:text-gray-900">{lang.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Section 2: Add Others (Searchable Dropdown) */}
        <div className="pt-4 border-t border-gray-100">
          <p className="text-sm font-bold text-gray-800 mb-3">Ajoutez d'autres langues</p>
          <div className="relative" ref={dropdownRef}>
            <div 
              onClick={() => setShowDropdown(!showDropdown)}
              className="flex items-center justify-between w-full p-3 border border-gray-300 rounded bg-white cursor-pointer hover:border-gray-400"
            >
              <span className="text-sm text-gray-500">Sélectionner des langues...</span>
              <ChevronDown size={18} className={`transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
            </div>

            {showDropdown && (
              <div className="absolute top-full left-0 w-full mt-1 bg-white border border-gray-300 rounded shadow-lg z-50 max-h-60 overflow-y-auto">
                {availableOthers.map(lang => (
                  <div 
                    key={lang}
                    onClick={() => {
                      toggleLanguage(lang);
                      setShowDropdown(false);
                    }}
                    className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer"
                  >
                    {lang}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Displaying selected "Other" languages beneath the dropdown */}
          <div className="mt-4 space-y-3">
            {data.languages?.filter(lang => !PRIMARY_LANGUAGES.some(p => p.id === lang)).map(lang => (
              <label key={lang} className="flex items-center gap-3 cursor-pointer group w-fit">
                 <div className="relative flex items-center">
                  <input
                    type="checkbox"
                    className="peer appearance-none w-5 h-5 border-2 border-gray-300 rounded checked:bg-blue-600 checked:border-blue-600 transition-all"
                    checked={true}
                    onChange={() => toggleLanguage(lang)}
                  />
                  <Check className="absolute w-3.5 h-3.5 text-white opacity-100 left-0.5" strokeWidth={4} />
                </div>
                <span className="text-sm text-gray-700">{lang}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {submitted && (!data.languages || data.languages.length === 0) && (
        <p className="text-red-600 text-sm font-bold">Veuillez sélectionner au moins une langue.</p>
      )}
    </div>
  );
}