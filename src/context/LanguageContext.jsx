import { createContext, useContext, useEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { CONTENT } from "../translation";
import { langFromPath, localizePath } from "../lib/i18n";

const LanguageContext = createContext();

// The language comes from the URL ("/en/..." is English, everything else
// Bulgarian), so every language version is a separate, indexable page.
export function LanguageProvider({ children }) {
  const { pathname } = useLocation();
  const lang = langFromPath(pathname);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      t: CONTENT[lang],
      // Turns a site path ("/classes") into this language's URL ("/en/classes")
      localePath: (path) => localizePath(path, lang),
    }),
    [lang]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useLanguage = () => useContext(LanguageContext);
