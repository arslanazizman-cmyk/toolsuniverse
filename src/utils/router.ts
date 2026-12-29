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

export function shouldUseHashRouting(hostname?: string, protocol?: string): boolean {
  const host = hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  const proto = protocol ?? (typeof window !== 'undefined' ? window.location.protocol : '');
  return proto === 'file:' || host.endsWith('.github.io');
}

export function splitPathAndSearch(raw: string): { pathname: string; search: string } {
  const stripped = raw.startsWith('#') ? raw.slice(1) : raw;
  const qIndex = stripped.indexOf('?');
  if (qIndex === -1) {
    return { pathname: stripped || '/', search: '' };
  }
  return {
    pathname: stripped.slice(0, qIndex) || '/',
    search: stripped.slice(qIndex),
  };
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

export function resolveRouteFromLocation(
  pathname: string,
  search = '',
  hash = '',
  hostname = '',
  protocol = '',
): RouteMatch {
  // Always honor explicit hash routes (#/tools/...) used on GitHub Pages
  if (hash.startsWith('#/')) {
    const parts = splitPathAndSearch(hash);
    return parseRoute(parts.pathname, parts.search);
  }
  // When running on GitHub Pages without a hash route, default cleanly to home
  // so repository subpaths like /tools-universe/ always load the app.
  if (shouldUseHashRouting(hostname, protocol)) {
    return { page: 'home' };
  }
  return parseRoute(pathname, search);
}

export function getCurrentRoute(): RouteMatch {
  if (typeof window === 'undefined') return { page: 'home' };
  return resolveRouteFromLocation(
    window.location.pathname,
    window.location.search,
    window.location.hash,
    window.location.hostname,
    window.location.protocol,
  );
}

export function getHref(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return shouldUseHashRouting() ? `#${normalized}` : normalized;
}

export function navigateTo(path: string): void {
  const normalized = path.startsWith('/') ? path : `/${path}`;

  if (shouldUseHashRouting()) {
    const nextHash = `#${normalized}`;
    if (window.location.hash === nextHash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.location.hash = nextHash;
    window.scrollTo({ top: 0, behavior: 'auto' });
    return;
  }

  if (window.location.pathname + window.location.search === normalized) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  window.history.pushState({}, '', normalized);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'auto' });
}
