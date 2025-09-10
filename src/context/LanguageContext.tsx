"use client";

import React, { createContext, useState, useEffect, ReactNode, useContext } from "react";
import { Translations } from "@/types/translations";

const LOCAL_STORAGE_KEY = "appLanguage";

type Language = "en" | "ar";

interface LanguageContextProps {
  language: Language;
  translations: Translations | null;
  direction: "ltr" | "rtl";
  toggleLanguage: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

const languageConfig: Record<Language, { direction: "ltr" | "rtl"; displayName: string }> = {
  en: { direction: "ltr", displayName: "English" },
  ar: { direction: "rtl", displayName: "العربية" },
};

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>("en");
  const [translations, setTranslations] = useState<Translations | null>(null);
  const [loadingTranslations, setLoadingTranslations] = useState<boolean>(false);

  const { direction } = languageConfig[language];

  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedLanguage = localStorage.getItem(LOCAL_STORAGE_KEY) as Language;
      if (storedLanguage) {
        setLanguage(storedLanguage);
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(LOCAL_STORAGE_KEY, language);
    }

    loadTranslations(language);

    document.documentElement.setAttribute("dir", direction);
    document.documentElement.setAttribute("lang", language);
  }, [language, direction]);

  const loadTranslations = async (lang: Language) => {
    setLoadingTranslations(true);
    try {
      const translationModule = await import(`@/translations/${lang}.json`);
      setTranslations(translationModule.default.translations);
    } catch (error) {
      console.error(`Error loading translations for language: ${lang}`, error);
    } finally {
      setLoadingTranslations(false);
    }
  };

  const toggleLanguage = (lang: Language) => {
    if (lang === "en" || lang === "ar") {
      setLanguage(lang);
    } else {
      console.warn("Invalid language selected, only 'en' or 'ar' are allowed.");
    }
  };

  return (
    <LanguageContext.Provider value={{ language, translations, direction, toggleLanguage }}>
      {loadingTranslations ? (
        <div className="h-screen flex justify-center items-center">Loading...</div>
      ) : (
        children
      )}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextProps => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};