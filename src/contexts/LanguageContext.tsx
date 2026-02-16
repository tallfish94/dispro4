import React, { createContext, useContext, useState, useEffect } from 'react';
import { Language, translations } from '@/i18n/translations';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  dir: 'rtl' | 'ltr';
  // Print settings
  printLanguage: Language;
  setPrintLanguage: (lang: Language) => void;
  tp: (key: string) => string; // translate for print
  printDir: 'rtl' | 'ltr';
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

const LANGUAGE_KEY = 'laser_food_language';
const PRINT_LANGUAGE_KEY = 'laser_food_print_language';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('ar');
  const [printLanguage, setPrintLanguageState] = useState<Language>('fr');

  useEffect(() => {
    const stored = localStorage.getItem(LANGUAGE_KEY) as Language | null;
    if (stored && (stored === 'ar' || stored === 'fr' || stored === 'en')) {
      setLanguageState(stored);
      updateDocumentDirection(stored);
    } else {
      // Default to Arabic
      updateDocumentDirection('ar');
    }

    // Load print language
    const storedPrint = localStorage.getItem(PRINT_LANGUAGE_KEY) as Language | null;
    if (storedPrint && (storedPrint === 'ar' || storedPrint === 'fr' || storedPrint === 'en')) {
      setPrintLanguageState(storedPrint);
    }
  }, []);

  const updateDocumentDirection = (lang: Language) => {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', lang);
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem(LANGUAGE_KEY, lang);
    updateDocumentDirection(lang);
  };

  const setPrintLanguage = (lang: Language) => {
    setPrintLanguageState(lang);
    localStorage.setItem(PRINT_LANGUAGE_KEY, lang);
  };

  const t = (key: string): string => {
    const translation = translations[key];
    if (!translation) {
      console.warn(`Missing translation for key: ${key}`);
      return key;
    }
    return translation[language];
  };

  // Translate for print - uses print language instead of UI language
  const tp = (key: string): string => {
    const translation = translations[key];
    if (!translation) {
      console.warn(`Missing translation for key: ${key}`);
      return key;
    }
    return translation[printLanguage];
  };

  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const printDir = printLanguage === 'ar' ? 'rtl' : 'ltr';

  return (
    <LanguageContext.Provider value={{ 
      language, 
      setLanguage, 
      t, 
      dir,
      printLanguage,
      setPrintLanguage,
      tp,
      printDir
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

// Re-export for backward compatibility
export type { Language } from '@/i18n/translations';
