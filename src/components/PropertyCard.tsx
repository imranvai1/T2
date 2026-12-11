import React, { useState } from 'react';
import { ArrowUpRight, Building2, Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Property } from '../types/realEstate';
import { formatArea, formatBdtPrice } from '../utils/formatters';
import { sanitizeSafeUrl } from '../utils/validation';

interface PropertyCardProps {
  property: Property;
  variant?: 'editorial' | 'light';
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  variant = 'editorial',
}) => {
  const { navigate, wishlistIds, toggleWishlist, siteContent } = useApp();
  const [imgFailed, setImgFailed] = useState(false);

  const saved = wishlistIds.includes(property.id);
  const isAvailable = property.status === 'Available';
  const isDark = variant === 'editorial';

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <article
      onMouseMove={handleMouseMove}
      onClick={() => navigate(`/properties/${property.slug}`)}
      className={`mouse-sheen-card group flex flex-col overflow-hidden rounded-2xl border transition-all duration-400 cursor-pointer ${
        isDark
          ? 'border-white/10 bg-[#222E25] text-[#F5F3ED] hover:border-[#B99B65]/50 hover:-translate-y-1 shadow-[0_14px_34px_rgba(8,14,10,0.28)]'
          : 'border-[#18221B]/10 bg-white text-[#18221B] hover:border-[#B99B65]/60 hover:-translate-y-1 shadow-sm hover:shadow-lg'
      }`}
    >
      {/* Clean Architectural Photography */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#18221B]">
        {!imgFailed && sanitizeSafeUrl(property.coverImage) ? (
          <img
            src={sanitizeSafeUrl(property.coverImage)}
            alt={property.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] ${
              !isAvailable ? 'grayscale-[35%] opacity-85' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#263329] p-6 text-center text-[#F5F3ED]">
            <Building2 className="h-8 w-8 text-[#B99B65]" />
            <p className="mt-2 font-serif text-lg">{property.title}</p>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#18221B]/85 via-transparent to-black/20" />

        {/* Single Minimal Status Marker Top-Left (only when non-Available or Signature) */}
        <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
          {!isAvailable ? (
            <span className="rounded-full bg-[#18221B]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#F5F3ED]">
              {property.status}
            </span>
          ) : property.isPremium ? (
              <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#18221B]">
                Top Pick
              </span>
          ) : null}
        </div>

        {/* Minimal Wishlist Circle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(property.id);
          }}
          aria-label={
            saved ? `Remove ${property.title} from wishlist` : `Save ${property.title} to wishlist`
          }
          className="absolute right-3.5 top-3.5 inline-flex h-9 w-9 items-center justify-center rounded-full liquid-glass text-[#F5F3ED] hover:bg-white/25 transition-colors cursor-pointer z-10"
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-[#B99B65] text-[#B99B65]' : ''}`} />
        </button>

        {/* Bottom Overlay Price + Category */}
        <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between text-[#F5F3ED]">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B99B65]">
              {property.listingType} · {property.category}
            </p>
            <p className="mt-0.5 text-lg font-semibold tracking-tight tabular-nums">
              {formatBdtPrice(property.priceBdt, property.listingType)}
            </p>
          </div>
          <span className="text-[11px] font-medium text-[#C5D0C4]">{property.location}</span>
        </div>
      </div>

      {/* Minimal Editorial Footer */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3
            className={`font-serif text-xl font-medium leading-snug transition-colors ${
              isDark
                ? 'text-[#F5F3ED] group-hover:text-white'
                : 'text-[#18221B] group-hover:text-[#2F3E33]'
            }`}
          >
            {property.title}
          </h3>

          <div
            className={`mt-2.5 flex flex-wrap items-center gap-1.5 text-xs tabular-nums ${
              isDark ? 'text-[#C5D0C4]' : 'text-[#6B7A6F]'
            }`}
          >
            {property.bedrooms > 0 && (
              <>
                <span>{property.bedrooms} Beds</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            {property.bathrooms > 0 && (
              <>
                <span>{property.bathrooms} Baths</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{formatArea(property.sqft, siteContent.measurementUnit)}</span>
          </div>
        </div>

        <div
          className={`mt-4 flex items-center justify-between border-t pt-3.5 text-xs ${
            isDark ? 'border-white/10 text-[#C5D0C4]' : 'border-[#18221B]/8 text-[#6B7A6F]'
          }`}
        >
          <span className="truncate">{property.neighborhood || property.location}</span>
          <span
            className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap transition-transform group-hover:translate-x-0.5 ${
              isDark ? 'text-[#F5F3ED]' : 'text-[#18221B]'
            }`}
          >
            <span>View Details</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#B99B65]" />
          </span>
        </div>
      </div>
    </article>
  );
};
