import { ArrowRight } from 'lucide-react';
import type { ToolItem } from '../data/toolsCatalog';
import { getToolColorTheme } from '../utils/toolColors';
import { getHref, navigateTo } from '../utils/router';
import { ToolIcon } from './ToolIcons';

interface ColoredToolCardProps {
  tool: ToolItem;
  index: number;
  description?: string;
  size?: 'lg' | 'md';
}

export function ColoredToolCard({
  tool,
  index,
  description,
  size = 'md',
}: ColoredToolCardProps) {
  const theme = getToolColorTheme(tool);
  const floatDelayMs = (index % 6) * 260;
  const paddingCls = size === 'lg' ? 'p-6' : 'p-5';

  function handleClick(e: React.MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateTo(`/tools/${tool.slug}`);
  }

  return (
    <div className="flex h-full">
      <a
        href={getHref(`/tools/${tool.slug}`)}
        onClick={handleClick}
        data-brand-color={theme.bg}
        data-revealed="true"
        style={{
          background: `linear-gradient(155deg, ${theme.bg} 0%, ${theme.bgDark} 100%)`,
        }}
        className={`group relative flex w-full flex-col overflow-hidden rounded-xl text-white shadow-xs transition-transform duration-200 ease-out hover:-translate-y-1.5 hover:shadow-xl active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1A1A] ${paddingCls}`}
      >
        {/* Diagonal glossy sheen sweep on hover */}
        <span className="tu-card-sheen" aria-hidden="true" />

        {/* Top logo emblem row */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span
            className={`tu-badge-float inline-flex shrink-0 items-center justify-center rounded-lg bg-white font-display font-extrabold tracking-tight shadow-xs transition-transform duration-200 ease-out group-hover:scale-110 group-hover:-rotate-6 ${
              size === 'lg' ? 'h-11 min-w-11 px-2.5 text-sm' : 'h-10 min-w-10 px-2 text-xs'
            }`}
            style={{
              color: theme.bg,
              animationDelay: `${floatDelayMs}ms`,
            }}
          >
            {theme.monogram ? (
              <span>{theme.monogram}</span>
            ) : (
              <ToolIcon name={tool.icon} className={size === 'lg' ? 'h-5 w-5' : 'h-4.5 w-4.5'} />
            )}
          </span>

          {theme.targetMonogram && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide text-white/95 transition-transform duration-200 group-hover:translate-x-1">
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
              {theme.targetMonogram}
            </span>
          )}
        </div>

        {/* Tool title & description */}
        <h3
          className={`relative z-10 mt-4 font-display font-bold tracking-tight text-white ${
            size === 'lg' ? 'text-lg' : 'text-[15px]'
          }`}
        >
          {tool.name}
        </h3>
        <p
          className={`relative z-10 mt-1.5 flex-1 leading-relaxed text-white/90 ${
            size === 'lg' ? 'text-sm' : 'text-xs'
          }`}
        >
          {description || tool.shortDescription}
        </p>

        {/* Action affordance */}
        <span className="relative z-10 mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
          Open Tool
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1.5"
            aria-hidden="true"
          />
        </span>
      </a>
    </div>
  );
}
