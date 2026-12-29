import { ArrowRight } from 'lucide-react';
import type { ToolItem } from '../data/toolsCatalog';
import { getToolColorTheme } from '../utils/toolColors';
import { navigateTo } from '../utils/router';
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
  const staggerMs = Math.min(index, 11) * 45;
  const paddingCls = size === 'lg' ? 'p-6' : 'p-5';

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    navigateTo(`/tools/${tool.slug}`);
  }

  return (
    <a
      href={`/tools/${tool.slug}`}
      onClick={handleClick}
      data-brand-color={theme.bg}
      style={{
        background: `linear-gradient(155deg, ${theme.bg} 0%, ${theme.bgDark} 100%)`,
        animationDelay: `${staggerMs}ms`,
      }}
      className={`tu-card-animate group relative flex flex-col overflow-hidden rounded-xl text-white shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1A1A] ${paddingCls}`}
    >
      {/* Top logo emblem row */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-white font-display font-extrabold tracking-tight shadow-xs transition-transform duration-200 group-hover:scale-105 ${
            size === 'lg' ? 'h-11 min-w-11 px-2.5 text-sm' : 'h-10 min-w-10 px-2 text-xs'
          }`}
          style={{ color: theme.bg }}
        >
          {theme.monogram ? (
            <span>{theme.monogram}</span>
          ) : (
            <ToolIcon name={tool.icon} className={size === 'lg' ? 'h-5 w-5' : 'h-4.5 w-4.5'} />
          )}
        </span>

        {theme.targetMonogram && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide text-white/90">
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
            {theme.targetMonogram}
          </span>
        )}
      </div>

      {/* Tool title & description */}
      <h3
        className={`mt-4 font-display font-bold tracking-tight text-white ${
          size === 'lg' ? 'text-lg' : 'text-[15px]'
        }`}
      >
        {tool.name}
      </h3>
      <p
        className={`mt-1.5 flex-1 leading-relaxed text-white/88 ${
          size === 'lg' ? 'text-sm' : 'text-xs'
        }`}
      >
        {description || tool.shortDescription}
      </p>

      {/* Action affordance */}
      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
        Open Tool
        <ArrowRight
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
          aria-hidden="true"
        />
      </span>
    </a>
  );
}
