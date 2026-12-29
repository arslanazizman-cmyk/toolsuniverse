import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { CATEGORIES } from '../data/toolsCatalog';
import { getHref, navigateTo, type RouteMatch } from '../utils/router';

interface LayoutProps {
  route: RouteMatch;
  children: React.ReactNode;
}

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Tools', path: '/tools' },
  { label: 'About', path: '/about' },
  { label: 'FAQ', path: '/faq' },
  { label: 'Contact', path: '/contact' },
];

export function Layout({ route, children }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleNav(e: React.MouseEvent, path: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setMobileOpen(false);
    navigateTo(path);
  }

  function isActive(path: string): boolean {
    if (path === '/') return route.page === 'home';
    if (path === '/tools') return route.page === 'tools' || route.page === 'tool';
    return `/${route.page}` === path;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#333333]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-50 border-b border-[#E5E5E5] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single text wordmark */}
          <a
            href={getHref('/')}
            onClick={(e) => handleNav(e, '/')}
            className="font-display text-xl font-extrabold tracking-tight text-[#1A1A1A] whitespace-nowrap shrink-0"
          >
            TOOLS <span className="text-[#D71920]">UNIVERSE</span>
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {NAV_LINKS.map((item) => (
              <a
                key={item.path}
                href={getHref(item.path)}
                onClick={(e) => handleNav(e, item.path)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                  isActive(item.path)
                    ? 'border-b-2 border-[#D71920] text-[#D71920]'
                    : 'text-[#333333] hover:text-[#D71920]'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="hidden md:flex items-center shrink-0">
            <a
              href={getHref('/tools')}
              onClick={(e) => handleNav(e, '/tools')}
              className="rounded-lg bg-[#D71920] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#A50F17] whitespace-nowrap shrink-0"
            >
              Explore All Tools
            </a>
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#1A1A1A] hover:bg-[#F5F5F5] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[#E5E5E5] bg-white px-4 pb-5 pt-3 md:hidden"
          >
            <div className="flex flex-col space-y-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.path}
                  href={getHref(item.path)}
                  onClick={(e) => handleNav(e, item.path)}
                  className={`flex min-h-[44px] items-center rounded-lg px-3 text-base font-medium transition-colors ${
                    isActive(item.path)
                      ? 'bg-[#FDF2F2] text-[#D71920]'
                      : 'text-[#333333] hover:bg-[#F5F5F5]'
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <a
                href={getHref('/tools')}
                onClick={(e) => handleNav(e, '/tools')}
                className="mt-2 flex min-h-[44px] items-center justify-center rounded-lg bg-[#D71920] px-4 text-sm font-semibold text-white hover:bg-[#A50F17]"
              >
                Explore All Tools
              </a>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#E5E5E5] bg-[#F5F5F5] text-[#333333]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
            {/* Brand column */}
            <div>
              <a
                href={getHref('/')}
                onClick={(e) => handleNav(e, '/')}
                className="font-display text-xl font-extrabold tracking-tight text-[#1A1A1A]"
              >
                TOOLS <span className="text-[#D71920]">UNIVERSE</span>
              </a>
              <p className="mt-3 text-sm leading-relaxed text-[#595959]">
                All Your Digital Tools in One Universe. Convert, edit, compress, calculate, and create directly in your browser.
              </p>
              <div className="mt-5">
                <p className="text-xs font-semibold text-[#1A1A1A]">Follow Us</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#595959]">
                  {['Facebook', 'Instagram', 'YouTube', 'LinkedIn', 'X'].map((network, i, arr) => (
                    <span key={network} className="inline-flex items-center gap-2">
                      <a
                        href={getHref('/contact')}
                        onClick={(e) => handleNav(e, '/contact')}
                        className="hover:text-[#D71920] transition-colors"
                      >
                        {network}
                      </a>
                      {i < arr.length - 1 && <span aria-hidden="true">|</span>}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="text-sm font-semibold text-[#1A1A1A]">Quick Links</h3>
              <ul className="mt-3 space-y-2 text-sm text-[#595959]">
                {[
                  ['Home', '/'],
                  ['About Us', '/about'],
                  ['Contact Us', '/contact'],
                  ['FAQ', '/faq'],
                  ['Privacy Policy', '/privacy'],
                  ['Terms and Conditions', '/terms'],
                  ['Disclaimer', '/disclaimer'],
                ].map(([label, path]) => (
                  <li key={path}>
                    <a
                      href={getHref(path)}
                      onClick={(e) => handleNav(e, path)}
                      className="transition-colors hover:text-[#D71920]"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Tool Categories */}
            <div>
              <h3 className="text-sm font-semibold text-[#1A1A1A]">Tool Categories</h3>
              <ul className="mt-3 space-y-2 text-sm text-[#595959]">
                {CATEGORIES.map((cat) => (
                  <li key={cat.id}>
                    <a
                      href={getHref(`/tools?category=${cat.id}`)}
                      onClick={(e) => handleNav(e, `/tools?category=${cat.id}`)}
                      className="transition-colors hover:text-[#D71920]"
                    >
                      {cat.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Popular shortcuts */}
            <div>
              <h3 className="text-sm font-semibold text-[#1A1A1A]">Popular Tools</h3>
              <ul className="mt-3 space-y-2 text-sm text-[#595959]">
                {[
                  ['PDF to Word', '/tools/pdf-to-word'],
                  ['Word to PDF', '/tools/word-to-pdf'],
                  ['Image Compressor', '/tools/image-compressor'],
                  ['JPG to PNG', '/tools/jpg-to-png'],
                  ['Percentage Calculator', '/tools/percentage-calculator'],
                  ['QR Code Generator', '/tools/qr-code-generator'],
                ].map(([label, path]) => (
                  <li key={path}>
                    <a
                      href={getHref(path)}
                      onClick={(e) => handleNav(e, path)}
                      className="transition-colors hover:text-[#D71920]"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-[#E0E0E0] pt-6 text-xs text-[#595959] sm:flex-row sm:items-center">
            <p>© 2026 Tools Universe. All Rights Reserved.</p>
            <p>Browser-based utilities · No software installation required</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
