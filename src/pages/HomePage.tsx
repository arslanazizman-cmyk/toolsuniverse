import { useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import {
  CATEGORIES,
  FAQ_ITEMS,
  getToolsByCategory,
  HOW_IT_WORKS_STEPS,
  POPULAR_TOOLS,
  type ToolCategoryId,
  WHY_CHOOSE_ITEMS,
} from '../data/toolsCatalog';
import { SearchBar } from '../components/SearchBar';
import { ColoredToolCard } from '../components/ColoredToolCard';
import { ToolIcon } from '../components/ToolIcons';
import { getHref, navigateTo } from '../utils/router';
import heroWorkspaceImg from '../assets/images/hero_tools_workspace.webp';
import aboutStudioImg from '../assets/images/about_studio_minimal.webp';

export function HomePage() {
  const [activeCategory, setActiveCategory] = useState<ToolCategoryId>('pdf-tools');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [aboutImgFailed, setAboutImgFailed] = useState(false);

  const visibleTools = getToolsByCategory(activeCategory);

  function go(e: React.MouseEvent, path: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateTo(path);
  }

  return (
    <div className="bg-white">
      {/* HERO SECTION */}
      <section className="border-b border-[#E5E5E5] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-7 px-4 py-8 sm:gap-10 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-xs font-semibold text-[#D71920] sm:text-sm">
              Free Online PDF, Image &amp; Document Tools — No Install
            </p>
            <h1
              className="mt-2.5 font-display text-3xl font-extrabold tracking-tight text-[#1A1A1A] sm:mt-3 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              All Your Digital Tools Free in One Universe
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#595959] sm:text-lg">
              Convert PDF to Word, compress images, merge files, edit converted documents online, calculate percentages, and format code free in your browser—fast, private, and ready on any device.
            </p>

            <div className="mt-7 max-w-xl">
              <SearchBar placeholder="Search for a tool..." size="lg" />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={getHref('/tools')}
                onClick={(e) => go(e, '/tools')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#D71920] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A50F17] whitespace-nowrap"
              >
                Explore All Tools
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#popular-tools"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-[#DCDCDC] bg-white px-6 py-3 text-sm font-semibold text-[#1A1A1A] transition-colors hover:border-[#D71920] hover:text-[#D71920] whitespace-nowrap"
              >
                Popular Tools
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            {heroImgFailed ? (
              <div className="flex h-full min-h-[280px] items-center justify-center rounded-2xl bg-[#F5F5F5] p-8 text-center">
                <div>
                  <p className="font-display text-2xl font-bold text-[#1A1A1A]">
                    All Digital Tools Ready
                  </p>
                  <p className="mt-2 text-sm text-[#595959]">
                    PDF · Image · Document · Text · Calculators · Developer
                  </p>
                </div>
              </div>
            ) : (
              <img
                src={heroWorkspaceImg}
                alt="Tools Universe free online PDF converter, image compressor, and document editor workspace"
                width={800}
                height={597}
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="aspect-[4/3] h-full w-full rounded-2xl border border-[#E5E5E5] object-cover sm:min-h-[280px] lg:aspect-auto lg:max-h-[440px]"
              />
            )}
          </div>
        </div>
      </section>

      {/* POPULAR TOOLS */}
      <section id="popular-tools" className="mx-auto max-w-7xl px-4 py-11 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#1A1A1A]">
              Popular Online Tools
            </h2>
            <p className="mt-2 text-sm text-[#595959] sm:text-base">
              Start with our most searched free PDF converters, image compressors, calculators, and QR code generator.
            </p>
          </div>
          <a
            href={getHref('/tools')}
            onClick={(e) => go(e, '/tools')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D71920] hover:text-[#A50F17] whitespace-nowrap"
          >
            View all tools
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {POPULAR_TOOLS.map((tool, idx) => (
            <ColoredToolCard
              key={tool.slug}
              tool={tool}
              index={idx}
              description={tool.popularDescription || tool.shortDescription}
              size="lg"
            />
          ))}
        </div>
      </section>

      {/* EXPLORE TOOLS BY CATEGORY */}
      <section id="categories" className="border-y border-[#E5E5E5] bg-[#FAFAFA]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#1A1A1A]">
              Explore Free Tools by Category
            </h2>
            <p className="mt-2 text-sm text-[#595959] sm:text-base">
              Browse PDF, image, document, text, calculator, and developer tools—each color-coded by file format for quick recognition.
            </p>
          </div>

          {/* Interactive category filter tabs */}
          <div
            role="tablist"
            aria-label="Tool categories"
            className="mt-6 flex flex-nowrap gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:mt-8 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          >
            {CATEGORIES.map((cat) => {
              const count = getToolsByCategory(cat.id).length;
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#D71920] text-white'
                      : 'border border-[#E5E5E5] bg-white text-[#333333] hover:border-[#D71920] hover:text-[#D71920]'
                  }`}
                >
                  <ToolIcon name={cat.icon} className="h-4 w-4" />
                  {cat.name}
                  <span className={`tabular-nums text-xs ${active ? 'text-white/80' : 'text-[#767676]'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {visibleTools.map((tool, idx) => (
              <ColoredToolCard
                key={`${activeCategory}-${tool.slug}`}
                tool={tool}
                index={idx}
                size="md"
              />
            ))}
          </div>

          <div className="mt-8 text-center">
            <a
              href={getHref(`/tools?category=${activeCategory}`)}
              onClick={(e) => go(e, `/tools?category=${activeCategory}`)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#DCDCDC] bg-white px-5 py-2.5 text-sm font-semibold text-[#1A1A1A] transition-colors hover:border-[#D71920] hover:text-[#D71920]"
            >
              Browse Full Directory
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* WHY CHOOSE TOOLS UNIVERSE */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#1A1A1A]">
              Why Choose Tools Universe?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#595959] sm:text-base">
              Built to handle everyday files, images, text, calculations, and code cleanly right inside your web browser.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-8">
            {WHY_CHOOSE_ITEMS.map((item) => (
              <div key={item.title} className="border-t border-[#E5E5E5] pt-5">
                <div className="flex items-center gap-2.5 text-[#D71920]">
                  <ToolIcon name={item.icon} className="h-5 w-5" />
                  <h3 className="font-display text-base font-bold text-[#1A1A1A]">{item.title}</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#595959]">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y border-[#E5E5E5] bg-[#F5F5F5]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#1A1A1A]">
            How It Works
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((s) => (
              <div key={s.step} className="rounded-xl border border-[#E5E5E5] bg-white p-6">
                <p className="text-xs font-bold text-[#D71920]">{s.step}</p>
                <h3 className="mt-2 font-display text-lg font-bold text-[#1A1A1A]">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#595959]">{s.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            {aboutImgFailed ? (
              <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-[#F5F5F5] text-sm text-[#595959]">
                Tools Universe Workspace
              </div>
            ) : (
              <img
                src={aboutStudioImg}
                alt="Bright minimalist desk with laptop and documents representing free browser-based Tools Universe utilities"
                width={880}
                height={491}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setAboutImgFailed(true)}
                className="aspect-video w-full rounded-2xl border border-[#E5E5E5] object-cover"
              />
            )}
          </div>
          <div className="lg:col-span-6">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#1A1A1A]">
              Welcome to Tools Universe
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#595959] sm:text-base">
              Tools Universe is a free all-in-one online toolkit designed to make file conversion, document editing, image compression, and everyday calculations faster and simpler.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#595959] sm:text-base">
              Built for students, professionals, and businesses, every supported tool runs securely inside your web browser with no complicated software to install.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={getHref('/about')}
                onClick={(e) => go(e, '/about')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D71920] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A50F17]"
              >
                About Us
              </a>
              <a
                href={getHref('/contact')}
                onClick={(e) => go(e, '/contact')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#DCDCDC] bg-white px-5 py-2.5 text-sm font-semibold text-[#1A1A1A] hover:border-[#D71920] hover:text-[#D71920]"
              >
                Contact Us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ PREVIEW */}
      <section className="border-t border-[#E5E5E5] bg-[#FAFAFA]">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-center font-display text-3xl font-bold tracking-tight text-[#1A1A1A]">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 divide-y divide-[#E5E5E5] rounded-xl border border-[#E5E5E5] bg-white">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-[#1A1A1A] hover:text-[#D71920] sm:text-base"
                  >
                    <span>{idx + 1}. {item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#D71920] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-[#595959]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
