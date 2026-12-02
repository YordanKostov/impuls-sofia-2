import { createContext, useContext, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { applyHead, buildHead } from "../lib/seo";

// Set only while prerendering: the page's head is recorded here so the build
// can write it into the static HTML.
export const HeadCollectorContext = createContext(null);

// Title, description, canonical/hreflang links, social tags and structured
// data of the current page. Options: see buildHead in lib/seo.js.
export default function useSeo(options) {
  const { lang } = useLanguage();
  const { pathname } = useLocation();
  const collector = useContext(HeadCollectorContext);

  const head = buildHead({ ...options, lang, pathname });
  if (collector) collector.head = head;

  const serialized = JSON.stringify(head);
  useEffect(() => {
    applyHead(JSON.parse(serialized));
  }, [serialized]);
}
