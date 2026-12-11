import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LayoutGrid, Map as MapIcon, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PropertySearchPanel } from '../components/PropertySearchPanel';
import { PropertyCard } from '../components/PropertyCard';
import { DhakaMapExplorer } from '../components/DhakaMapExplorer';
import {
  DEFAULT_FILTERS,
  filterProperties,
  sortProperties,
} from '../utils/propertyFilters';
import type { PropertyFilterState } from '../types/realEstate';

export const PropertiesPage: React.FC = () => {
  const { currentPath, properties, filters, setFilters, navigate } = useApp();
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const queryIdx = currentPath.indexOf('?');
    if (queryIdx === -1) return;
    const params = new URLSearchParams(currentPath.slice(queryIdx + 1));
    const typeParam = params.get('type');
    const locParam = params.get('location');

    if (!typeParam && !locParam) return;
    setFilters((prev) => {
      const next = { ...DEFAULT_FILTERS, sortBy: prev.sortBy };
      if (typeParam === 'sale') next.listingType = 'Sale';
      if (typeParam === 'rent') next.listingType = 'Rent';
      if (typeParam === 'commercial') next.category = 'Commercial';
      if (typeParam === 'lands') next.category = 'Land';
      if (typeParam === 'premium') next.premiumOnly = true;
      if (locParam) next.location = locParam;
      return next;
    });
  }, [currentPath, setFilters]);

  const filtered = sortProperties(filterProperties(properties, filters, false), filters.sortBy);

  const activeFilterCount = [
    filters.search !== '',
    filters.listingType !== 'All',
    filters.category !== 'All',
    filters.location !== 'All',
    filters.minPrice !== '',
    filters.maxPrice !== '',
    filters.bedrooms !== 'Any',
    filters.bathrooms !== 'Any',
    filters.minSqft !== '',
    filters.furnishing !== 'All',
    filters.availability !== 'All',
    filters.premiumOnly,
  ].filter(Boolean).length;

  const headingTitle = (() => {
    if (filters.category === 'Land') return 'Land & Plots';
    if (
      filters.category === 'Commercial' ||
      filters.category === 'Commercial Space' ||
      filters.category === 'Office' ||
      filters.category === 'Building'
    ) {
      return 'Commercial';
    }
    if (filters.premiumOnly) return 'Featured Homes';
    if (filters.listingType === 'Sale') return 'For Sale';
    if (filters.listingType === 'Rent') return 'For Rent';
    return 'All Properties';
  })();

  return (
    <div className="min-h-screen bg-[#18221B] pt-[142px] sm:pt-[152px] lg:pt-[116px] pb-20 text-[#F5F3ED]">
      {/* Header with Filters Button Only by Default */}
      <section className="border-b border-white/10 bg-[#141D17] py-10">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B99B65]">
                Taqwa Realtor · Dhaka
              </p>
              <h1 className="mt-1.5 font-serif text-4xl font-medium sm:text-5xl">
                {headingTitle}
              </h1>
            </div>
            <p className="text-xs text-[#C5D0C4] tabular-nums">
              {filtered.length} {filtered.length === 1 ? 'listing' : 'listings'}
            </p>
          </div>

          {/* Filters Bar Row: Only the Filters Button + Quick Controls by Default */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                aria-expanded={filtersOpen}
                className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold transition-all cursor-pointer ${
                  filtersOpen
                    ? 'bg-[#B99B65] text-[#18221B] shadow-md'
                    : 'liquid-glass text-[#F5F3ED] hover:bg-white/20'
                }`}
              >
                {filtersOpen ? (
                  <>
                    <X className="h-4 w-4" />
                    <span>Close Filters</span>
                  </>
                ) : (
                  <>
                    <SlidersHorizontal className="h-4 w-4 text-[#B99B65]" />
                    <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
                  </>
                )}
              </button>

              <label className="inline-flex items-center gap-2 text-xs text-[#C5D0C4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.premiumOnly}
                  onChange={(e) => setFilters((p) => ({ ...p, premiumOnly: e.target.checked }))}
                  className="h-4 w-4 accent-[#B99B65]"
                />
                <span>Featured Only</span>
              </label>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFilters(DEFAULT_FILTERS);
                    navigate('/properties');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-medium text-[#F5F3ED] hover:bg-white/16 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <select
                aria-label="Sort properties"
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    sortBy: e.target.value as PropertyFilterState['sortBy'],
                  }))
                }
                className="rounded-full border border-white/15 bg-[#222E25] px-4 py-2.5 text-xs font-medium text-[#F5F3ED] focus:border-[#B99B65] focus:outline-none"
              >
                <option value="featured">Sort: Top Picks</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="sqft-desc">Size: Largest First</option>
                <option value="newest">Newest</option>
              </select>

              <div className="flex rounded-full border border-white/15 bg-[#222E25] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[#F5F3ED] text-[#18221B]'
                      : 'text-[#C5D0C4] hover:text-white'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('map')}
                  aria-label="Map view"
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'map'
                      ? 'bg-[#F5F3ED] text-[#18221B]'
                      : 'text-[#C5D0C4] hover:text-white'
                  }`}
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  <span>Map</span>
                </button>
              </div>
            </div>
          </div>

          {/* Expandable Full Filter Panel (Hidden Until User Clicks Filters) */}
          <AnimatePresence>
            {filtersOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="mt-5"
              >
                <PropertySearchPanel
                  darkSurface
                  onSubmitSearch={() => setFiltersOpen(false)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Results Grid or Live Google Map */}
      <section className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-8">
        {viewMode === 'map' ? (
          <DhakaMapExplorer filteredItems={filtered} />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#222E25] p-14 text-center">
            <h2 className="font-serif text-3xl font-medium text-[#F5F3ED]">
              No matching properties found
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs text-[#C5D0C4]">
              Try changing your price limit, area, or property type to see more results.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilters(DEFAULT_FILTERS);
                navigate('/properties');
              }}
              className="mt-6 rounded-full bg-[#F5F3ED] px-6 py-2.5 text-xs font-semibold text-[#18221B] hover:bg-white cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((prop) => (
              <PropertyCard key={prop.id} property={prop} variant="editorial" />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
