import { useEffect, useMemo, useState } from 'react';
import {
  CATEGORIES,
  getToolsByCategory,
  searchTools,
  TOOLS,
  type ToolCategoryId,
} from '../data/toolsCatalog';
import { SearchBar } from '../components/SearchBar';
import { ColoredToolCard } from '../components/ColoredToolCard';

export function ToolsDirectoryPage({ initialCategory }: { initialCategory?: string }) {
  const validCat = CATEGORIES.some((c) => c.id === initialCategory)
    ? (initialCategory as ToolCategoryId)
    : 'all';
  const [selectedCategory, setSelectedCategory] = useState<'all' | ToolCategoryId>(validCat);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setSelectedCategory(
      CATEGORIES.some((c) => c.id === initialCategory)
        ? (initialCategory as ToolCategoryId)
        : 'all',
    );
  }, [initialCategory]);

  const filteredTools = useMemo(() => {
    const base = selectedCategory === 'all' ? TOOLS : getToolsByCategory(selectedCategory);
    if (!query.trim()) return base;
    const matchedSlugs = new Set(searchTools(query).map((t) => t.slug));
    return base.filter((t) => matchedSlugs.has(t.slug));
  }, [selectedCategory, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#1A1A1A] sm:text-4xl">
          All Digital Tools
        </h1>
        <p className="mt-2 text-base text-[#595959]">
          Browse every PDF, image, document, text, calculator, and developer utility in one place.
        </p>
      </div>

      <div className="mt-7 max-w-xl">
        <SearchBar
          placeholder="Filter tools by name or keyword..."
          size="md"
          initialQuery={query}
          onQueryChange={setQuery}
          showDropdown={false}
        />
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
            selectedCategory === 'all'
              ? 'bg-[#D71920] text-white'
              : 'bg-[#F5F5F5] text-[#333333] hover:bg-[#ECECEC]'
          }`}
        >
          All Categories ({TOOLS.length})
        </button>
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#D71920] text-white'
                  : 'bg-[#F5F5F5] text-[#333333] hover:bg-[#ECECEC]'
              }`}
            >
              {cat.name} ({getToolsByCategory(cat.id).length})
            </button>
          );
        })}
      </div>

      {filteredTools.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] p-10 text-center">
          <p className="text-base font-semibold text-[#1A1A1A]">No matching tools found</p>
          <p className="mt-1 text-sm text-[#595959]">
            Try clearing your search or choosing another category.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('all');
            }}
            className="mt-4 min-h-[40px] rounded-lg bg-[#D71920] px-5 text-sm font-semibold text-white hover:bg-[#A50F17]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredTools.map((tool, idx) => (
            <ColoredToolCard
              key={`${selectedCategory}-${tool.slug}`}
              tool={tool}
              index={idx}
              size="md"
            />
          ))}
        </div>
      )}
    </div>
  );
}
