import { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { ToolsDirectoryPage } from './pages/ToolsDirectoryPage';
import { ToolDetailPage } from './pages/ToolDetailPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { FaqPage } from './pages/FaqPage';
import { LegalPage } from './pages/LegalPage';
import { getCurrentRoute, type RouteMatch } from './utils/router';
import { applyPageSeo } from './utils/seo';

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
        {route.page === 'home' && <HomePage />}
        {route.page === 'tools' && <ToolsDirectoryPage initialCategory={route.category} />}
        {route.page === 'tool' && route.slug && <ToolDetailPage slug={route.slug} />}
        {route.page === 'about' && <AboutPage />}
        {route.page === 'contact' && <ContactPage />}
        {route.page === 'faq' && <FaqPage />}
        {route.page === 'privacy' && <LegalPage type="privacy" />}
        {route.page === 'terms' && <LegalPage type="terms" />}
        {route.page === 'disclaimer' && <LegalPage type="disclaimer" />}
      </ErrorBoundary>
    </Layout>
  );
}
