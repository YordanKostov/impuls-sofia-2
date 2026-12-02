// Every page exists once per language: Bulgarian at the root ("/about"),
// English under a prefix ("/en/about"). The language is read from the URL so
// each language version has its own address search engines can index.
export const LANGS = ["bg", "en"];
export const DEFAULT_LANG = "bg";

export function langFromPath(pathname) {
  const prefixed = LANGS.find(
    (lang) =>
      lang !== DEFAULT_LANG &&
      (pathname === `/${lang}` || pathname.startsWith(`/${lang}/`))
  );
  return prefixed || DEFAULT_LANG;
}

// "/en/about" -> "/about", "/en" -> "/"
export function stripLang(pathname) {
  const lang = langFromPath(pathname);
  if (lang === DEFAULT_LANG) return pathname;
  return pathname.slice(lang.length + 1) || "/";
}

// ("/about", "en") -> "/en/about", ("/", "en") -> "/en"
export function localizePath(path, lang) {
  if (lang === DEFAULT_LANG) return path;
  return path === "/" ? `/${lang}` : `/${lang}${path}`;
}
