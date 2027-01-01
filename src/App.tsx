import { lazy, Suspense, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { getCurrentRoute, type RouteMatch } from './utils/router';
import { applyPageSeo } from './utils/seo';

const ToolsDirectoryPage = lazy(() =>
  import('./pages/ToolsDirectoryPage').then((m) => ({ default: m.ToolsDirectoryPage })),
);
const ToolDetailPage = lazy(() =>
  import('./pages/ToolDetailPage').then((m) => ({ default: m.ToolDetailPage })),
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })),
);
const FaqPage = lazy(() =>
  import('./pages/FaqPage').then((m) => ({ default: m.FaqPage })),
);
const LegalPage = lazy(() =>
  import('./pages/LegalPage').then((m) => ({ default: m.LegalPage })),
);

export default function App() {
  const [route, setRoute] = useState<RouteMatch>(() => getCurrentRoute());

  useEffect(() => {
    const onRouteChange = () => {
      setRoute(getCurrentRoute());
    };
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener('hashchange', onRouteChange);
    return () => {
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener('hashchange', onRouteChange);
    };
  }, []);

  useEffect(() => {
    applyPageSeo(route);
  }, [route]);

  return (
    <Layout route={route}>
      <ErrorBoundary key={`${route.page}-${route.slug || ''}-${route.category || ''}`}>
        <Suspense
          fallback={
            <div className="mx-auto flex min-h-[45vh] max-w-4xl items-center justify-center px-4 text-sm text-[#595959]">
              Loading…
            </div>
          }
        >
          {route.page === 'home' && <HomePage />}
          {route.page === 'tools' && <ToolsDirectoryPage initialCategory={route.category} />}
          {route.page === 'tool' && route.slug && <ToolDetailPage slug={route.slug} />}
          {route.page === 'about' && <AboutPage />}
          {route.page === 'contact' && <ContactPage />}
          {route.page === 'faq' && <FaqPage />}
          {route.page === 'privacy' && <LegalPage type="privacy" />}
          {route.page === 'terms' && <LegalPage type="terms" />}
          {route.page === 'disclaimer' && <LegalPage type="disclaimer" />}
        </Suspense>
      </ErrorBoundary>
    </Layout>
  );
}
