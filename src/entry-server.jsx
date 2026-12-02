// Build-time entry: renders a page to HTML for scripts/prerender.js
import { StrictMode } from "react";
import { prerenderToNodeStream } from "react-dom/static";
import { StaticRouter } from "react-router-dom";
import App from "./App.jsx";
import { HeadCollectorContext } from "./hooks/useSeo";
import { buildHead, headToHtml } from "./lib/seo";
import { CONTENT } from "./translation";

export { LANGS, localizePath } from "./lib/i18n";
export { STATIC_PAGES, SITE_URL, absoluteUrl } from "./lib/seo";

export async function render(url) {
  const collector = {};
  // prerender (unlike renderToString) waits for the lazy-loaded pages
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <HeadCollectorContext.Provider value={collector}>
        <StaticRouter location={url}>
          <App />
        </StaticRouter>
      </HeadCollectorContext.Provider>
    </StrictMode>,
    // React moves bigger <Suspense> contents after the footer, hidden until an
    // inline script puts them in place; keep the page in reading order instead
    { progressiveChunkSize: Infinity }
  );

  let html = "";
  for await (const chunk of prelude) html += chunk;

  if (html.includes('<template id="B:')) {
    throw new Error(`${url}: part of the page was not rendered in place`);
  }
  if (!collector.head) throw new Error(`${url} did not call useSeo()`);
  return { html, head: headToHtml(collector.head) };
}

// Head of the shell served for every URL that isn't prerendered (articles).
// No URL-specific tags: the right ones are set in the browser once it loads.
export function shellHead() {
  const home = CONTENT.bg.seo.home;
  const head = buildHead({
    lang: "bg",
    pathname: "/",
    title: home.title,
    description: home.description,
  });
  head.tags = head.tags.filter(
    ({ attrs }) =>
      attrs.rel !== "canonical" &&
      attrs.rel !== "alternate" &&
      attrs.property !== "og:url"
  );
  return headToHtml(head);
}
