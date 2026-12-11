import React, { useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatBdtPrice } from '../utils/formatters';
import { DEFAULT_FILTERS } from '../utils/propertyFilters';

export const SearchOverlay: React.FC = () => {
  const {
    searchOverlayOpen,
    setSearchOverlayOpen,
    properties,
    navigate,
    setFilters,
    siteContent,
  } = useApp();
  const [term, setTerm] = useState('');

  if (!searchOverlayOpen) return null;

  const visible = properties.filter((p) => ['Available', 'Sold', 'Rented'].includes(p.status));
  const matches = term.trim()
    ? visible
        .filter((p) =>
          `${p.title} ${p.location} ${p.address} ${p.category}`
            .toLowerCase()
            .includes(term.trim().toLowerCase()),
        )
        .slice(0, 6)
    : visible.slice(0, 4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters({ ...DEFAULT_FILTERS, search: term });
    setSearchOverlayOpen(false);
    navigate('/properties');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick property search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#102B2B]/70 px-4 pt-20 backdrop-blur-xs"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#102B2B]/15 bg-[#F5F3ED] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#102B2B]/10 pb-4">
          <p className="font-serif text-2xl font-semibold text-[#102B2B]">
            Search Taqwa Portfolio
          </p>
          <button
            type="button"
            onClick={() => setSearchOverlayOpen(false)}
            aria-label="Close search dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[#102B2B]/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#87958D]" />
            <input
              type="text"
              autoFocus
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search Gulshan, penthouse, Banani commercial, 4 bedroom..."
              className="w-full rounded-lg border border-[#102B2B]/20 bg-white py-3 pl-10 pr-4 text-sm text-[#102B2B] focus:border-[#B99B65] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#102B2B] px-5 py-3 text-xs font-semibold text-[#F5F3ED] hover:bg-[#14243D]"
          >
            Search All
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {siteContent.configuredLocations.slice(0, 6).map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => {
                setFilters({ ...DEFAULT_FILTERS, location: loc });
                setSearchOverlayOpen(false);
                navigate('/properties');
              }}
              className="rounded-md border border-[#102B2B]/15 bg-white px-2.5 py-1 text-xs font-medium text-[#102B2B] hover:border-[#B99B65]"
            >
              {loc}
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-2">
          {matches.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSearchOverlayOpen(false);
                navigate(`/properties/${p.slug}`);
              }}
              className="flex w-full items-center justify-between gap-4 rounded-lg border border-[#102B2B]/10 bg-white p-3 text-left hover:border-[#B99B65] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={p.coverImage}
                  alt={p.title}
                  referrerPolicy="no-referrer"
                  className="h-12 w-16 shrink-0 rounded object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate font-serif text-base font-semibold text-[#102B2B]">
                    {p.title}
                  </p>
                  <p className="truncate text-xs text-[#87958D]">
                    {p.location} · {p.category} · {formatBdtPrice(p.priceBdt, p.listingType)}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#B99B65]" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
