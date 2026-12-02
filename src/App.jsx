import { lazy, Suspense, useEffect, useRef } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { Analytics } from "@vercel/analytics/react";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import { LanguageProvider } from "./context/LanguageContext";
import { stripLang } from "./lib/i18n";

// Everything except the landing page is loaded on demand
const About = lazy(() => import("./pages/About"));
const Classes = lazy(() => import("./pages/Classes"));
const Gallery = lazy(() => import("./pages/Gallery"));
const Contact = lazy(() => import("./pages/Contact"));
const News = lazy(() => import("./pages/News"));
const Article = lazy(() => import("./components/Article"));
const Admin = lazy(() => import("./pages/Admin"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Visitor statistics (Vercel Web Analytics, no cookies). Visits to the
// club's own admin page are left out.
function skipAdmin(event) {
  return new URL(event.url).pathname.startsWith("/admin") ? null : event;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  const previous = useRef(pathname);

  useEffect(() => {
    // Switching language keeps the visitor where they were on the page
    const samePage = stripLang(previous.current) === stripLang(pathname);
    previous.current = pathname;
    if (!samePage) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

// The pages of one language. Static pages are also listed in STATIC_PAGES
// (lib/seo.js) so the build prerenders them.
const pages = (
  <>
    <Route index element={<Home />} />
    <Route path="about" element={<About />} />
    <Route path="classes" element={<Classes />} />
    <Route path="gallery" element={<Gallery />} />
    <Route path="news" element={<News />} />
    <Route path="news/:slug" element={<Article />} />
    <Route path="contact" element={<Contact />} />
    <Route path="*" element={<NotFound />} />
  </>
);

// Rendered inside a router: BrowserRouter in the browser (main.jsx),
// StaticRouter when the build prerenders pages (entry-server.jsx)
export default function App() {
  return (
    <LanguageProvider>
      <MotionConfig reducedMotion="user">
        <ScrollToTop />
        <Layout>
          <Suspense fallback={<div className="min-h-[70vh]" />}>
            <Routes>
              <Route path="/en">{pages}</Route>
              <Route path="/admin" element={<Admin />} />
              <Route path="/">{pages}</Route>
            </Routes>
          </Suspense>
        </Layout>
        <Analytics beforeSend={skipAdmin} />
      </MotionConfig>
    </LanguageProvider>
  );
}
