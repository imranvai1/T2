import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Property } from '../types/realEstate';
import { IMG_HERO } from '../data/seedData';
import { formatArea, formatBdtPrice } from '../utils/formatters';
import { sanitizeSafeUrl } from '../utils/validation';

interface RotatingWheelCarouselProps {
  properties: Property[];
}

export const RotatingWheelCarousel: React.FC<RotatingWheelCarouselProps> = ({ properties }) => {
  const { navigate, siteContent } = useApp();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );

  const total = properties.length;

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (total <= 1 || paused) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % total);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [total, paused]);

  if (total === 0) return null;

  const prev = () => setActiveIndex((i) => (i - 1 + total) % total);
  const next = () => setActiveIndex((i) => (i + 1) % total);

  const getOffset = (idx: number) => {
    let diff = idx - activeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  const stepX = viewportWidth < 640 ? 210 : viewportWidth < 1024 ? 265 : 305;

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* 3D Perspective Picture Carousel Stage */}
      <div
        className="relative mx-auto flex h-[435px] sm:h-[475px] w-full items-center justify-center overflow-hidden"
        style={{ perspective: '1400px' }}
      >
        {properties.map((prop, idx) => {
          const offset = getOffset(idx);
          const abs = Math.abs(offset);
          const isVisible = viewportWidth < 640 ? abs <= 1 : abs <= 2;
          if (!isVisible) return null;

          const translateX = offset * stepX;
          const translateZ = -abs * 155;
          const rotateY = offset * -18;
          const scale = offset === 0 ? 1 : abs === 1 ? 0.86 : 0.74;
          const opacity = offset === 0 ? 1 : abs === 1 ? 0.76 : 0.42;

          return (
            <div
              key={prop.id}
              onClick={() => {
                if (offset === 0) {
                  navigate(`/properties/${prop.slug}`);
                } else {
                  setActiveIndex(idx);
                }
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (offset === 0) navigate(`/properties/${prop.slug}`);
                  else setActiveIndex(idx);
                }
              }}
              aria-label={`Featured home: ${prop.title}`}
              className={`absolute w-[min(430px,84vw)] cursor-pointer rounded-2xl border bg-[#222E25] text-[#F5F3ED] transition-all duration-500 ease-out overflow-hidden ${
                offset === 0
                  ? 'border-[#B99B65]/55 shadow-[0_28px_60px_rgba(6,10,7,0.65)]'
                  : 'border-white/12 shadow-[0_18px_40px_rgba(6,10,7,0.45)]'
              }`}
              style={{
                transform: `translate3d(${translateX}px, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                zIndex: 20 - abs * 5,
              }}
            >
              <div className="relative h-52 sm:h-64 w-full overflow-hidden bg-[#18221B]">
                <img
                  src={sanitizeSafeUrl(prop.coverImage, IMG_HERO)}
                  alt={prop.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#222E25] via-transparent to-black/25" />
                <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
                  <span className="rounded-full bg-[#B99B65] px-3 py-1 text-[10px] sm:text-[11px] font-semibold text-[#18221B]">
                    Top Pick
                  </span>
                  <span className="rounded-full bg-[#18221B]/85 px-3 py-1 text-[10px] sm:text-[11px] font-medium text-[#F5F3ED]">
                    {prop.status}
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-6">
                <p className="text-[11px] uppercase tracking-widest text-[#B99B65]">
                  {prop.category} · For {prop.listingType}
                </p>
                <h3 className="mt-1 font-serif text-xl sm:text-2xl font-medium leading-snug text-[#F5F3ED] line-clamp-1">
                  {prop.title}
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#C5D0C4] truncate">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B99B65]" />
                  <span className="truncate">{prop.address}</span>
                </p>

                <div className="mt-4 sm:mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 sm:pt-4">
                  <div>
                    <p className="text-base sm:text-lg font-semibold text-[#B99B65] tabular-nums">
                      {formatBdtPrice(prop.priceBdt, prop.listingType)}
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#C5D0C4] tabular-nums">
                      {prop.bedrooms > 0 ? `${prop.bedrooms} Beds · ` : ''}
                      {formatArea(prop.sqft, siteContent.measurementUnit)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-3.5 sm:px-4 py-2 text-xs font-semibold text-[#F5F3ED] hover:bg-[#F5F3ED] hover:text-[#18221B] transition-colors">
                    <span>View</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Picture Carousel Controls */}
      <div className="mt-4 flex items-center justify-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous home"
          className="inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border border-white/20 text-[#F5F3ED] hover:border-[#B99B65] hover:text-[#B99B65] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {properties.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActiveIndex(i)}
              aria-label={`Show ${p.title}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                i === activeIndex ? 'w-7 bg-[#B99B65]' : 'w-2 bg-white/30'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={next}
          aria-label="Next home"
          className="inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border border-white/20 text-[#F5F3ED] hover:border-[#B99B65] hover:text-[#B99B65] transition-colors cursor-pointer"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
