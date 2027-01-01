import { lazy, Suspense } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { getCategoryById, getToolBySlug, getToolsByCategory } from '../data/toolsCatalog';
import { ColoredToolCard } from '../components/ColoredToolCard';
import { ToolIcon } from '../components/ToolIcons';
import { getToolColorTheme } from '../utils/toolColors';
import { getHref, navigateTo } from '../utils/router';

const DevToolWorkspace = lazy(() =>
  import('../components/tools/DevToolWorkspace').then((m) => ({ default: m.DevToolWorkspace })),
);
const CalcToolWorkspace = lazy(() =>
  import('../components/tools/CalcToolWorkspace').then((m) => ({ default: m.CalcToolWorkspace })),
);
const TextToolWorkspace = lazy(() =>
  import('../components/tools/TextToolWorkspace').then((m) => ({ default: m.TextToolWorkspace })),
);
const ImageToolWorkspace = lazy(() =>
  import('../components/tools/ImageToolWorkspace').then((m) => ({ default: m.ImageToolWorkspace })),
);
const PdfDocToolWorkspace = lazy(() =>
  import('../components/tools/PdfDocToolWorkspace').then((m) => ({ default: m.PdfDocToolWorkspace })),
);
const WatermarkImagePdfWorkspace = lazy(() =>
  import('../components/tools/WatermarkImagePdfWorkspace').then((m) => ({
    default: m.WatermarkImagePdfWorkspace,
  })),
);

export function ToolDetailPage({ slug }: { slug: string }) {
  const tool = getToolBySlug(slug);

  if (!tool) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-[#1A1A1A]">Tool Not Found</h1>
        <p className="mt-3 text-sm text-[#595959]">
          We couldn’t find a tool matching “{slug}”. Browse the directory to open any available utility.
        </p>
        <button
          type="button"
          onClick={() => navigateTo('/tools')}
          className="mt-6 min-h-[42px] rounded-lg bg-[#D71920] px-6 text-sm font-semibold text-white hover:bg-[#A50F17]"
        >
          Browse All Tools
        </button>
      </div>
    );
  }

  const category = getCategoryById(tool.category);
  const theme = getToolColorTheme(tool);
  const related = getToolsByCategory(tool.category)
    .filter((t) => t.slug !== tool.slug)
    .slice(0, 4);

  function go(e: React.MouseEvent, path: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateTo(path);
  }

  return (
    <div className="bg-white">
      {/* Header strip */}
      <section className="border-b border-[#E5E5E5] bg-[#FAFAFA]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-xs text-[#595959]">
            <a href={getHref('/')} onClick={(e) => go(e, '/')} className="hover:text-[#D71920]">Home</a>
            <span aria-hidden="true">/</span>
            <a
              href={getHref(`/tools?category=${tool.category}`)}
              onClick={(e) => go(e, `/tools?category=${tool.category}`)}
              className="hover:text-[#D71920]"
            >
              {category?.name || 'Tools'}
            </a>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#1A1A1A]">{tool.name}</span>
          </nav>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex items-start gap-4">
              <span
                className="flex h-12 min-w-12 shrink-0 items-center justify-center rounded-xl px-2.5 font-display text-sm font-extrabold tracking-tight text-white shadow-xs"
                style={{
                  background: `linear-gradient(155deg, ${theme.bg} 0%, ${theme.bgDark} 100%)`,
                }}
              >
                {theme.monogram ? (
                  <span>{theme.monogram}</span>
                ) : (
                  <ToolIcon name={tool.icon} className="h-6 w-6" />
                )}
              </span>
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1A1A1A] sm:text-3xl">
                  {tool.name}
                </h1>
                <p className="mt-1 text-sm text-[#595959] sm:text-base">
                  {tool.shortDescription}
                </p>
              </div>
            </div>
            <a
              href={getHref(`/tools?category=${tool.category}`)}
              onClick={(e) => go(e, `/tools?category=${tool.category}`)}
              className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-semibold text-[#595959] hover:text-[#D71920] whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to {category?.name}
            </a>
          </div>

          <p className="mt-4 flex items-center gap-1.5 text-xs text-[#595959]">
            <Lock className="h-3.5 w-3.5 text-[#D71920]" aria-hidden="true" />
            Files and inputs are processed locally inside your browser session. Always keep backup copies of important original files.
          </p>
        </div>
      </section>

      {/* Main working workspace */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-5 sm:p-8">
          <Suspense
            fallback={
              <div className="flex min-h-[220px] items-center justify-center text-sm text-[#595959]">
                Loading tool workspace…
              </div>
            }
          >
            {tool.engine === 'developer' && <DevToolWorkspace tool={tool} />}
            {tool.engine === 'calculator' && <CalcToolWorkspace tool={tool} />}
            {tool.engine === 'text' && <TextToolWorkspace tool={tool} />}
            {tool.engine === 'image' && <ImageToolWorkspace tool={tool} />}
            {tool.slug === 'watermark-add-in-pdf' ? (
              <WatermarkImagePdfWorkspace />
            ) : (
              (tool.engine === 'pdf' || tool.engine === 'document') && <PdfDocToolWorkspace tool={tool} />
            )}
          </Suspense>
        </div>

        {/* How to use this tool */}
        {tool.steps.length > 0 && (
          <div className="mt-12 grid grid-cols-1 gap-8 border-t border-[#E5E5E5] pt-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 className="font-display text-xl font-bold text-[#1A1A1A]">
                How to use {tool.name}
              </h2>
              <p className="mt-2 text-sm text-[#595959]">
                Follow these quick steps to finish your task.
              </p>
            </div>
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
              {tool.steps.map((step, i) => (
                <li key={i} className="rounded-xl bg-[#F5F5F5] p-4">
                  <p className="text-xs font-bold text-[#D71920]">Step {i + 1}</p>
                  <p className="mt-1 text-sm text-[#333333]">{step}</p>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Related tools */}
        {related.length > 0 && (
          <div className="mt-12 border-t border-[#E5E5E5] pt-10">
            <h2 className="font-display text-xl font-bold text-[#1A1A1A]">
              More {category?.name}
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((r, idx) => (
                <ColoredToolCard key={`${tool.slug}-${r.slug}`} tool={r} index={idx} size="md" />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
