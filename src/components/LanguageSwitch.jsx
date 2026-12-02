import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { LANGS, localizePath, stripLang } from "../lib/i18n";

// Links to the current page in each language (real links, so search engines
// find both versions too)
export default function LanguageSwitch({ size = "sm" }) {
  const { lang } = useLanguage();
  const { pathname, search, hash } = useLocation();
  const page = stripLang(pathname);
  const pad = size === "lg" ? "px-6 py-2" : "px-3 py-1";

  return (
    <div className="flex items-center rounded-full border border-ink/10 bg-white/60 p-1">
      {LANGS.map((code) => (
        <Link
          key={code}
          to={`${localizePath(page, code)}${search}${hash}`}
          hrefLang={code}
          lang={code}
          aria-current={lang === code ? "true" : undefined}
          className={`${pad} rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
            lang === code
              ? "bg-ink text-white shadow-sm"
              : "text-ink-500 hover:text-ink"
          }`}
        >
          {code}
        </Link>
      ))}
    </div>
  );
}
