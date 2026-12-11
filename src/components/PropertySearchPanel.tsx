import React, { useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_FILTERS, filterProperties } from '../utils/propertyFilters';
import type {
  FurnishingStatus,
  PropertyCategory,
  PropertyFilterState,
} from '../types/realEstate';

interface PropertySearchPanelProps {
  compact?: boolean;
  darkSurface?: boolean;
  onSubmitSearch?: () => void;
}

const CATEGORIES: Array<'All' | 'Commercial' | PropertyCategory> = [
  'All',
  'Apartment',
  'Residential Flat',
  'Duplex',
  'Penthouse',
  'Luxury Residence',
  'Commercial',
  'Commercial Space',
  'Office',
  'Land',
  'Building',
];

export const PropertySearchPanel: React.FC<PropertySearchPanelProps> = ({
  compact = false,
  darkSurface = true,
  onSubmitSearch,
}) => {
  const { properties, filters, setFilters, siteContent, navigate, setFilterBarOpen } = useApp();
  const [expanded, setExpanded] = useState(!compact);

  const matchCount = filterProperties(properties, filters, false).length;

  const update = <K extends keyof PropertyFilterState>(key: K, val: PropertyFilterState[K]) => {
    setFilters((prev) => ({ ...prev, [key]: val }));
  };

  const applyPurposeTab = (tab: 'All' | 'Sale' | 'Rent' | 'Commercial' | 'Lands') => {
    if (tab === 'All') {
      setFilters((prev) => ({ ...prev, listingType: 'All', category: 'All' }));
    } else if (tab === 'Sale') {
      setFilters((prev) => ({
        ...prev,
        listingType: 'Sale',
        category: prev.category === 'Land' || prev.category === 'Commercial' ? 'All' : prev.category,
      }));
    } else if (tab === 'Rent') {
      setFilters((prev) => ({
        ...prev,
        listingType: 'Rent',
        category: prev.category === 'Land' ? 'All' : prev.category,
      }));
    } else if (tab === 'Commercial') {
      setFilters((prev) => ({ ...prev, listingType: 'All', category: 'Commercial' }));
    } else {
      setFilters((prev) => ({ ...prev, listingType: 'All', category: 'Land' }));
    }
  };

  const activePurposeTab = (() => {
    if (filters.category === 'Land') return 'Lands';
    if (
      filters.category === 'Commercial' ||
      filters.category === 'Commercial Space' ||
      filters.category === 'Office' ||
      filters.category === 'Building'
    ) {
      return 'Commercial';
    }
    if (filters.listingType === 'Sale') return 'Sale';
    if (filters.listingType === 'Rent') return 'Rent';
    return 'All';
  })();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFilterBarOpen(false);
    if (onSubmitSearch) {
      onSubmitSearch();
    } else {
      navigate('/properties');
    }
  };

  const fieldCls = darkSurface
    ? 'w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-xs sm:text-sm text-[#F5F3ED] placeholder:text-[#F5F3ED]/45 focus:border-[#B99B65] focus:bg-[#18221B]/90 focus:outline-none'
    : 'w-full rounded-xl border border-[#18221B]/15 bg-white px-3 py-2.5 text-xs sm:text-sm text-[#18221B] placeholder:text-[#18221B]/45 focus:border-[#B99B65] focus:outline-none';

  const labelCls = darkSurface
    ? 'block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C5D0C4] mb-1.5'
    : 'block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6B7A6F] mb-1.5';

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Property Filters"
      className={`w-full rounded-2xl p-4 sm:p-5 transition-all ${
        darkSurface
          ? 'liquid-glass-dark text-[#F5F3ED]'
          : 'liquid-glass-light text-[#18221B]'
      }`}
    >
      {/* Top Quick Purpose Pills + Area + Type + Actions */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
        {/* Purpose Switcher */}
        <div className="lg:col-span-4">
          <span className={labelCls}>Category</span>
          <div
            className={`no-scrollbar flex items-center gap-1 overflow-x-auto sm:grid sm:grid-cols-5 rounded-full p-1 ${
              darkSurface ? 'bg-black/25 border border-white/10' : 'bg-[#18221B]/8'
            }`}
          >
            {(['All', 'Sale', 'Rent', 'Commercial', 'Lands'] as const).map((tab) => {
              const active = activePurposeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => applyPurposeTab(tab)}
                  className={`flex-1 rounded-full px-3 sm:px-1 py-1.5 text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#F5F3ED] text-[#18221B] shadow-sm'
                      : darkSurface
                      ? 'text-[#F5F3ED]/80 hover:text-white'
                      : 'text-[#18221B]/75 hover:text-[#18221B]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* Location */}
        <div className="lg:col-span-3">
          <label htmlFor="search-location" className={labelCls}>
            Area
          </label>
          <select
            id="search-location"
            value={filters.location}
            onChange={(e) => update('location', e.target.value)}
            className={fieldCls}
          >
            <option value="All" className="text-[#18221B] bg-white">
              All Areas
            </option>
            {siteContent.configuredLocations.map((loc) => (
              <option key={loc} value={loc} className="text-[#18221B] bg-white">
                {loc}
              </option>
            ))}
          </select>
        </div>

        {/* Property Type */}
        <div className="lg:col-span-2">
          <label htmlFor="search-category" className={labelCls}>
            Type
          </label>
          <select
            id="search-category"
            value={filters.category}
            onChange={(e) => update('category', e.target.value as PropertyFilterState['category'])}
            className={fieldCls}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c} className="text-[#18221B] bg-white">
                {c === 'All' ? 'All Types' : c === 'Commercial' ? 'All Commercial' : c}
              </option>
            ))}
          </select>
        </div>

        {/* Actions */}
        <div className="lg:col-span-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className={`inline-flex h-[42px] items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              darkSurface
                ? 'border border-white/20 bg-white/10 text-[#F5F3ED] hover:bg-white/20'
                : 'border border-[#18221B]/20 bg-white text-[#18221B] hover:bg-[#F5F3ED]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{expanded ? 'Less' : 'More'}</span>
          </button>

          <button
            type="submit"
            className="inline-flex h-[42px] flex-1 items-center justify-center gap-2 rounded-full bg-[#F5F3ED] px-5 text-xs font-semibold text-[#18221B] hover:bg-white transition-colors whitespace-nowrap cursor-pointer tabular-nums"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Show {matchCount}</span>
          </button>
        </div>
      </div>

      {/* Expanded Filters (Price, Beds, Baths, Size, Furnishing, Status) */}
      {expanded && (
        <div
          className={`mt-4 grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-3 lg:grid-cols-8 ${
            darkSurface ? 'border-white/12' : 'border-[#18221B]/10'
          }`}
        >
          <div>
            <label htmlFor="filter-keyword" className={labelCls}>
              Search
            </label>
            <input
              id="filter-keyword"
              type="text"
              placeholder="Road, block..."
              value={filters.search}
              onChange={(e) => update('search', e.target.value)}
              className={fieldCls}
            />
          </div>

          <div>
            <label htmlFor="filter-min-price" className={labelCls}>
              Min Price
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              placeholder="BDT"
              value={filters.minPrice}
              onChange={(e) => update('minPrice', e.target.value)}
              className={`${fieldCls} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="filter-max-price" className={labelCls}>
              Max Price
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              placeholder="BDT"
              value={filters.maxPrice}
              onChange={(e) => update('maxPrice', e.target.value)}
              className={`${fieldCls} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="filter-beds" className={labelCls}>
              Bedrooms
            </label>
            <select
              id="filter-beds"
              value={filters.bedrooms}
              onChange={(e) => update('bedrooms', e.target.value as PropertyFilterState['bedrooms'])}
              className={fieldCls}
            >
              {(['Any', '1', '2', '3', '4', '5+'] as const).map((v) => (
                <option key={v} value={v} className="text-[#18221B] bg-white">
                  {v === 'Any' ? 'Any' : `${v}+ Beds`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-baths" className={labelCls}>
              Bathrooms
            </label>
            <select
              id="filter-baths"
              value={filters.bathrooms}
              onChange={(e) => update('bathrooms', e.target.value as PropertyFilterState['bathrooms'])}
              className={fieldCls}
            >
              {(['Any', '1', '2', '3', '4+'] as const).map((v) => (
                <option key={v} value={v} className="text-[#18221B] bg-white">
                  {v === 'Any' ? 'Any' : `${v}+ Baths`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-sqft" className={labelCls}>
              Min Size (Sq Ft)
            </label>
            <input
              id="filter-sqft"
              type="number"
              min={0}
              placeholder="e.g. 2000"
              value={filters.minSqft}
              onChange={(e) => update('minSqft', e.target.value)}
              className={`${fieldCls} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="filter-furnishing" className={labelCls}>
              Furnished?
            </label>
            <select
              id="filter-furnishing"
              value={filters.furnishing}
              onChange={(e) => update('furnishing', e.target.value as 'All' | FurnishingStatus)}
              className={fieldCls}
            >
              <option value="All" className="text-[#18221B] bg-white">
                Any
              </option>
              <option value="Furnished" className="text-[#18221B] bg-white">
                Furnished
              </option>
              <option value="Semi-Furnished" className="text-[#18221B] bg-white">
                Semi-Furnished
              </option>
              <option value="Unfurnished" className="text-[#18221B] bg-white">
                Unfurnished
              </option>
            </select>
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="filter-availability" className={labelCls}>
                Status
              </label>
              <select
                id="filter-availability"
                value={filters.availability}
                onChange={(e) =>
                  update('availability', e.target.value as PropertyFilterState['availability'])
                }
                className={fieldCls}
              >
                <option value="All" className="text-[#18221B] bg-white">
                  All
                </option>
                <option value="Available" className="text-[#18221B] bg-white">
                  Available
                </option>
                <option value="Sold" className="text-[#18221B] bg-white">
                  Sold
                </option>
                <option value="Rented" className="text-[#18221B] bg-white">
                  Rented
                </option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              aria-label="Reset filters"
              title="Reset"
              className={`inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                darkSurface
                  ? 'border border-white/15 bg-white/8 text-[#F5F3ED] hover:bg-white/18'
                  : 'border border-[#18221B]/15 bg-white text-[#18221B] hover:bg-[#F5F3ED]'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </form>
  );
};
