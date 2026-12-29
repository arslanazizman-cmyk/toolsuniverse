export interface RouteMatch {
  page:
    | 'home'
    | 'tools'
    | 'tool'
    | 'about'
    | 'contact'
    | 'faq'
    | 'privacy'
    | 'terms'
    | 'disclaimer';
  slug?: string;
  category?: string;
}

export function parseRoute(pathname: string, search = ''): RouteMatch {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);
  const category = params.get('category') || undefined;

  if (clean === '/') return { page: 'home' };
  if (clean === '/tools') return { page: 'tools', category };
  if (clean.startsWith('/tools/')) {
    const slug = clean.slice('/tools/'.length).split('/')[0];
    return { page: 'tool', slug };
  }
  if (clean === '/about') return { page: 'about' };
  if (clean === '/contact') return { page: 'contact' };
  if (clean === '/faq') return { page: 'faq' };
  if (clean === '/privacy') return { page: 'privacy' };
  if (clean === '/terms') return { page: 'terms' };
  if (clean === '/disclaimer') return { page: 'disclaimer' };
  return { page: 'home' };
}

export function navigateTo(path: string): void {
  if (window.location.pathname + window.location.search === path) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'auto' });
}
