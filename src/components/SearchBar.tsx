import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { getCategoryById, searchTools } from '../data/toolsCatalog';
import { navigateTo } from '../utils/router';
import { getToolColorTheme } from '../utils/toolColors';
import { ToolIcon } from './ToolIcons';

interface SearchBarProps {
  placeholder?: string;
  size?: 'lg' | 'md';
  initialQuery?: string;
  onQueryChange?: (query: string) => void;
  showDropdown?: boolean;
  className?: string;
}

export function SearchBar({
  placeholder = 'Search for a tool...',
  size = 'lg',
  initialQuery = '',
  onQueryChange,
  showDropdown = true,
  className = '',
}: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const listboxId = useId();

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const matches = useMemo(() => {
    if (!query.trim()) return [];
    return searchTools(query).slice(0, 8);
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  function handleInput(value: string) {
    setQuery(value);
    onQueryChange?.(value);
    if (showDropdown) setOpen(value.trim().length > 0);
  }

  function selectTool(slug: string) {
    setOpen(false);
    navigateTo(`/tools/${slug}`);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showDropdown || !open || matches.length === 0) {
      if (e.key === 'Enter' && query.trim() && showDropdown) {
        e.preventDefault();
        const all = searchTools(query);
        if (all.length === 1) selectTool(all[0].slug);
        else navigateTo('/tools');
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % matches.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + matches.length) % matches.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = matches[activeIndex];
      if (target) selectTool(target.slug);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  const paddingClass = size === 'lg' ? 'py-3.5 pl-12 pr-12 text-base' : 'py-2.5 pl-10 pr-10 text-sm';

  return (
    <div ref={wrapperRef} className={`relative w-full ${className}`}>
      <label htmlFor={inputId} className="sr-only">
        Search for a tool
      </label>
      <Search
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-[#D71920] ${
          size === 'lg' ? 'left-4 h-5 w-5' : 'left-3.5 h-4 w-4'
        }`}
        aria-hidden="true"
      />
      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(e) => handleInput(e.target.value)}
        onFocus={() => {
          if (showDropdown && query.trim()) setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={showDropdown && open}
        aria-controls={listboxId}
        aria-autocomplete="list"
        className={`w-full rounded-xl border border-[#DCDCDC] bg-white text-[#333333] placeholder:text-[#767676] transition-colors focus:border-[#D71920] focus:outline-none focus:ring-2 focus:ring-[#D71920]/15 ${paddingClass}`}
      />
      {query && (
        <button
          type="button"
          onClick={() => handleInput('')}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#595959] transition-colors hover:bg-[#F5F5F5] hover:text-[#1A1A1A]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}

      {showDropdown && open && query.trim().length > 0 && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 max-h-96 overflow-y-auto rounded-xl border border-[#E5E5E5] bg-white shadow-lg tu-scroll"
        >
          {matches.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-[#595959]">
              No tools matched <span className="font-semibold text-[#333333]">“{query}”</span>. Try searching for PDF, image, QR, or JSON.
            </div>
          ) : (
            <ul className="divide-y divide-[#F0F0F0]">
              {matches.map((tool, idx) => {
                const cat = getCategoryById(tool.category);
                const theme = getToolColorTheme(tool);
                const active = idx === activeIndex;
                return (
                  <li key={tool.slug} role="option" aria-selected={active}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectTool(tool.slug)}
                      className={`flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors ${
                        active ? 'bg-[#FDF2F2]' : 'hover:bg-[#F5F5F5]'
                      }`}
                    >
                      <span
                        className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg px-1.5 font-display text-[10px] font-extrabold tracking-tight text-white"
                        style={{ backgroundColor: theme.bg }}
                      >
                        {theme.monogram ? (
                          <span>{theme.monogram}</span>
                        ) : (
                          <ToolIcon name={tool.icon} className="h-4 w-4" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-[#1A1A1A]">
                          {tool.name}
                        </span>
                        <span className="block truncate text-xs text-[#595959]">
                          {cat?.name} · {tool.shortDescription}
                        </span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#D71920]" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
