import { SITE } from "./site";
import { LANGS, DEFAULT_LANG, localizePath, stripLang } from "./i18n";

export const SITE_URL = "https://www.impulssofia.com";
const DEFAULT_IMAGE = `${SITE_URL}/logo.png`;

// Pages prerendered to static HTML in every language and listed in the
// sitemap. A new page needs a <Route> in App.jsx, an entry here and a rewrite
// per language in vercel.json (the build fails if one is missing).
export const STATIC_PAGES = [
  "/",
  "/about",
  "/classes",
  "/gallery",
  "/news",
  "/contact",
];

const OG_LOCALES = { bg: "bg_BG", en: "en_GB" };

export const absoluteUrl = (path) => `${SITE_URL}${path}`;

// Builds the <head> tags of a page. `langs` lists the languages the page
// really exists in; when the current one isn't among them (an article without
// an English translation), the canonical points at the original instead.
export function buildHead({
  lang,
  pathname,
  title,
  description,
  image = DEFAULT_IMAGE,
  type = "website",
  langs = LANGS,
  noindex = false,
  jsonLd,
}) {
  const path = stripLang(pathname.replace(/(.)\/+$/, "$1"));
  const urlFor = (l) => absoluteUrl(localizePath(path, l));
  const canonical = urlFor(langs.includes(lang) ? lang : DEFAULT_LANG);
  const tags = [];
  const meta = (attrs) => tags.push({ tag: "meta", attrs });
  const link = (attrs) => tags.push({ tag: "link", attrs });

  if (description) meta({ name: "description", content: description });

  if (noindex) {
    meta({ name: "robots", content: "noindex" });
  } else {
    link({ rel: "canonical", href: canonical });
    if (langs.length > 1) {
      for (const l of langs) link({ rel: "alternate", hreflang: l, href: urlFor(l) });
      link({ rel: "alternate", hreflang: "x-default", href: urlFor(DEFAULT_LANG) });
    }
  }

  meta({ property: "og:type", content: type });
  meta({ property: "og:site_name", content: lang === "bg" ? "Импулс София" : "Impuls Sofia" });
  meta({ property: "og:title", content: title });
  if (description) meta({ property: "og:description", content: description });
  meta({ property: "og:url", content: canonical });
  meta({ property: "og:image", content: image });
  meta({ property: "og:locale", content: OG_LOCALES[lang] });
  for (const l of langs) {
    if (l !== lang) meta({ property: "og:locale:alternate", content: OG_LOCALES[l] });
  }

  if (jsonLd) {
    tags.push({
      tag: "script",
      attrs: { type: "application/ld+json" },
      content: JSON.stringify(jsonLd),
    });
  }

  return { title, tags };
}

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Server side: the head as HTML. Managed tags carry data-seo so the browser
// can swap them when the visitor moves to another page.
export function headToHtml({ title, tags }) {
  const lines = [`<title>${escapeHtml(title)}</title>`];
  for (const { tag, attrs, content } of tags) {
    const attrHtml = Object.entries(attrs)
      .map(([key, value]) => ` ${key}="${escapeHtml(value)}"`)
      .join("");
    lines.push(
      content === undefined
        ? `<${tag}${attrHtml} data-seo>`
        : // "<" escaped so text inside the JSON can't close the script tag
          `<${tag}${attrHtml} data-seo>${content.replace(/</g, "\\u003c")}</${tag}>`
    );
  }
  return lines.join("\n    ");
}

// Browser side: replace the managed tags with the current page's.
export function applyHead({ title, tags }) {
  document.title = title;
  document.head.querySelectorAll("[data-seo]").forEach((el) => el.remove());
  for (const { tag, attrs, content } of tags) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    el.setAttribute("data-seo", "");
    if (content !== undefined) el.textContent = content;
    document.head.append(el);
  }
}

// Structured data: the club as a local sports business, and the site itself
// (Google takes the site name shown in results from the WebSite entry).
export function clubJsonLd(t, lang) {
  const club = t.seo.club;
  return {
    "@context": "https://schema.org",
    "@type": "SportsClub",
    "@id": `${SITE_URL}/#club`,
    name: club.name,
    alternateName: ["Импулс София", "Impuls Sofia"],
    description: club.description,
    url: absoluteUrl(localizePath("/", lang)),
    logo: DEFAULT_IMAGE,
    image: [DEFAULT_IMAGE, `${SITE_URL}/studio/studio.webp`],
    telephone: SITE.phone.replace(/\s+/g, ""),
    email: SITE.email,
    foundingDate: "2017",
    sport: "Dancesport",
    address: {
      "@type": "PostalAddress",
      streetAddress: club.streetAddress,
      addressLocality: club.locality,
      postalCode: "1799",
      addressCountry: "BG",
    },
    areaServed: { "@type": "City", name: club.locality },
    sameAs: [SITE.facebook, SITE.instagram],
  };
}

export function websiteJsonLd(lang) {
  const name = lang === "bg" ? "Импулс София" : "Impuls Sofia";
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name,
    alternateName: [
      "Impuls Sofia",
      "Импулс София",
      "Клуб по спортни танци „Импулс – София“",
    ].filter((alt) => alt !== name),
    url: absoluteUrl(localizePath("/", lang)),
    inLanguage: lang,
  };
}
