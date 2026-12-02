// Last step of `npm run build`, after the browser build (dist/) and the
// server build of src/entry-server.jsx (dist-ssr/). Writes:
//   - every page of STATIC_PAGES in every language as ready-made HTML
//     ("/about" -> dist/about.html, "/en/about" -> dist/en/about.html,
//     "/en" -> dist/en/index.html),
//     so search engines get the content, title and links without running JS
//   - dist/spa.html: the empty shell served for all other URLs (articles)
//   - dist/sitemap.xml, including the published articles
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = path.join(root, "dist");
const { render, shellHead, LANGS, localizePath, STATIC_PAGES, absoluteUrl } =
  await import(pathToFileURL(path.join(root, "dist-ssr", "entry-server.js")).href);

const HTML_TAG = '<html lang="bg">';
const HEAD_BLOCK = /<!--app-head-->[\s\S]*?<!--\/app-head-->/;
const EMPTY_ROOT = '<div id="root"></div>';

const template = await fs.readFile(path.join(dist, "index.html"), "utf8");
if (!template.includes(HTML_TAG) || !HEAD_BLOCK.test(template) || !template.includes(EMPTY_ROOT)) {
  throw new Error(
    "dist/index.html is not the plain Vite template (already prerendered, or index.html changed). Run the full `npm run build`."
  );
}

// Replacement functions so a "$" in the page text is kept as is
function fillTemplate({ lang, head, body = "" }) {
  return template
    .replace(HTML_TAG, () => `<html lang="${lang}">`)
    .replace(HEAD_BLOCK, () => head)
    .replace(EMPTY_ROOT, () => `<div id="root">${body}</div>`);
}

// "/" -> index.html, "/en" -> en/index.html, "/en/about" -> en/about.html
function fileFor(url) {
  if (url === "/") return "index.html";
  const name = url.slice(1);
  return LANGS.includes(name) ? `${name}/index.html` : `${name}.html`;
}

async function write(file, content) {
  const target = path.join(dist, file);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, content);
}

// --- Pages ------------------------------------------------------------------

await write("spa.html", fillTemplate({ lang: "bg", head: shellHead() }));

const pageUrls = [];
for (const page of STATIC_PAGES) {
  for (const lang of LANGS) {
    const url = localizePath(page, lang);
    const { html, head } = await render(url);
    await write(fileFor(url), fillTemplate({ lang, head, body: html }));
    pageUrls.push(url);
  }
}
console.log(`Prerendered ${pageUrls.length} pages`);

// --- vercel.json ------------------------------------------------------------
// Vercel only serves "about.html" for "/about" through an explicit rewrite
// ("cleanUrls" would do it too, but it also redirects the Google Search
// Console verification file, which then stops verifying the site).

const vercel = JSON.parse(await fs.readFile(path.join(root, "vercel.json"), "utf8"));
const rewrites = vercel.rewrites || [];
const missing = pageUrls
  .filter((url) => url !== "/")
  .map((url) => ({ source: url, destination: `/${fileFor(url)}` }))
  .filter(
    (needed) =>
      !rewrites.some(
        (r) => r.source === needed.source && r.destination === needed.destination
      )
  );
if (missing.length) {
  throw new Error(
    `vercel.json needs these rewrites (before the catch-all):\n${JSON.stringify(missing, null, 2)}`
  );
}
if (rewrites.at(-1)?.destination !== "/spa.html") {
  throw new Error('vercel.json must end with the catch-all rewrite to "/spa.html"');
}

// --- Sitemap ----------------------------------------------------------------

async function fetchArticles() {
  const env = loadEnv("production", root, "VITE_");
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY) {
    console.warn("Supabase env vars missing: sitemap without articles");
    return [];
  }
  const supabase = createClient(
    env.VITE_SUPABASE_URL,
    env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    { auth: { persistSession: false } }
  );
  // "*" because the English columns are optional
  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .order("published_at", { ascending: false })
    .abortSignal(AbortSignal.timeout(15000));
  if (error) {
    console.warn(`Could not load articles (${error.message}): sitemap without them`);
    return [];
  }
  return data;
}

const escapeXml = (value) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const loc = (url) => escapeXml(absoluteUrl(encodeURI(url)));

// One <url> per language version, each listing all versions (and x-default)
function sitemapEntries(versions, lastmod) {
  const links = versions.length > 1
    ? [...versions, ["x-default", versions[0][1]]]
        .map(([lang, url]) => `\n    <xhtml:link rel="alternate" hreflang="${lang}" href="${loc(url)}"/>`)
        .join("")
    : "";
  return versions.map(
    ([, url]) =>
      `  <url>\n    <loc>${loc(url)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}${links}\n  </url>`
  );
}

const entries = STATIC_PAGES.flatMap((page) =>
  sitemapEntries(LANGS.map((lang) => [lang, localizePath(page, lang)]))
);

const articles = await fetchArticles();
for (const article of articles) {
  const page = `/news/${article.slug}`;
  // The English URL only counts when the article has been translated
  const langs = article.title_en ? LANGS : ["bg"];
  const date = article.updated_at || article.published_at;
  entries.push(
    ...sitemapEntries(
      langs.map((lang) => [lang, localizePath(page, lang)]),
      date ? new Date(date).toISOString().slice(0, 10) : undefined
    )
  );
}

await write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join("\n")}
</urlset>
`
);
console.log(`Sitemap: ${entries.length} URLs (${articles.length} articles)`);
