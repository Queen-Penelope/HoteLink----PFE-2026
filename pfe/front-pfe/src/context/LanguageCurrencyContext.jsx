import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import en from "../locales/en.json";
import fr from "../locales/fr.json";
import ar from "../locales/ar.json";

const TRANSLATIONS = { en, fr, ar };

export const CURRENCIES = {
  TND: { code: "TND", symbol: "TND", label: "Dinar Tunisien", rate: 1 },
  EUR: { code: "EUR", symbol: "€",   label: "Euro",           rate: 0.29 },
  USD: { code: "USD", symbol: "$",   label: "Dollar US",      rate: 0.31 },
};

const LOCALE_MAP = { fr: "fr-FR", en: "en-US", ar: "ar-TN" };

export const LANGUAGES = [
  { code: "fr", label: "Français", flag: "🇫🇷", dir: "ltr" },
  { code: "en", label: "English",  flag: "🇬🇧", dir: "ltr" },
  { code: "ar", label: "العربية",  flag: "🇹🇳", dir: "rtl" },
];

export const LanguageCurrencyContext = createContext();

export const LanguageCurrencyProvider = ({ children }) => {
  const [language, setLanguageState] = useState(
    () => localStorage.getItem("lang") || "fr"
  );
  const [currency, setCurrencyState] = useState(
    () => localStorage.getItem("currency") || "TND"
  );

  const setLanguage = (code) => {
    localStorage.setItem("lang", code);
    setLanguageState(code);
  };

  const setCurrency = (code) => {
    localStorage.setItem("currency", code);
    setCurrencyState(code);
  };

  useEffect(() => {
    const lang = LANGUAGES.find((l) => l.code === language);
    document.documentElement.lang = language;
    document.documentElement.dir = lang?.dir || "ltr";
  }, [language]);

  const t = useCallback(
    (key) => {
      const keys = key.split(".");
      let val = TRANSLATIONS[language];
      for (const k of keys) val = val?.[k];
      return val ?? key;
    },
    [language]
  );

  const formatPrice = useCallback(
    (amountInTND) => {
      if (amountInTND == null) return null;
      const curr = CURRENCIES[currency];
      const locale = LOCALE_MAP[language] || "fr-FR";
      const converted = Math.round(amountInTND * curr.rate);
      return `${converted.toLocaleString(locale)} ${curr.symbol}`;
    },
    [currency, language]
  );

  return (
    <LanguageCurrencyContext.Provider
      value={{ language, setLanguage, currency, setCurrency, t, formatPrice }}
    >
      {children}
    </LanguageCurrencyContext.Provider>
  );
};

export const useLC = () => useContext(LanguageCurrencyContext);
