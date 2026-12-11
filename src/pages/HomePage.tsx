import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, MapPin, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PropertySearchPanel } from '../components/PropertySearchPanel';
import { RotatingWheelCarousel } from '../components/RotatingWheelCarousel';
import { PropertyCard } from '../components/PropertyCard';
import { DhakaMapExplorer } from '../components/DhakaMapExplorer';
import {
  IMG_BANANI,
  IMG_BARIDHARA,
  IMG_COMMERCIAL,
  IMG_CTA,
  IMG_HERO,
  IMG_PENTHOUSE,
} from '../data/seedData';
import { DEFAULT_FILTERS } from '../utils/propertyFilters';
import { sanitizeSafeUrl } from '../utils/validation';

gsap.registerPlugin(ScrollTrigger);

const CATEGORY_TABS = [
  { id: 'Penthouse', label: 'Penthouse' },
  { id: 'Apartment', label: 'Apartment' },
  { id: 'Duplex', label: 'Duplex' },
  { id: 'Commercial', label: 'Commercial' },
  { id: 'Land', label: 'Land' },
] as const;

interface HeroSlide {
  id: string;
  image: string;
  area: string;
  headline: string;
  quote: string;
}

export const HomePage: React.FC = () => {
  const { properties, siteContent, navigate, setFilters, setFilterBarOpen } = useApp();
  const rootRef = useRef<HTMLDivElement | null>(null);

  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [showHeroFilters, setShowHeroFilters] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<'terrace' | 'pavilion' | null>('pavilion');
  const [selectedShowcaseCategory, setSelectedShowcaseCategory] =
    useState<(typeof CATEGORY_TABS)[number]['id']>('Penthouse');

  const heroSlides: HeroSlide[] = [
    {
      id: 'slide-1',
      image: sanitizeSafeUrl(siteContent.heroImage, IMG_HERO),
      area: 'Gulshan-2 · Dhaka',
      headline: siteContent.heroHeadline,
      quote: '“Where luxury meets living across Dhaka’s finest lakeside addresses.”',
    },
    {
      id: 'slide-2',
      image: sanitizeSafeUrl(IMG_PENTHOUSE, IMG_HERO),
      area: 'Gulshan Lakeview',
      headline: 'Skyline Calm Above the Water.',
      quote: '“Sunlit penthouses crafted for stillness, privacy, and lasting grace.”',
    },
    {
      id: 'slide-3',
      image: sanitizeSafeUrl(IMG_BARIDHARA, IMG_HERO),
      area: 'Baridhara Enclave',
      headline: 'Quiet Craft in Diplomatic Streets.',
      quote: '“Natural timber, warm stone, and verified deeds built for generations.”',
    },
    {
      id: 'slide-4',
      image: sanitizeSafeUrl(IMG_BANANI, IMG_HERO),
      area: 'Banani Block F',
      headline: 'Private Terraces in Green Light.',
      quote: '“Designed around open air, leafy views, and effortless family life.”',
    },
    {
      id: 'slide-5',
      image: sanitizeSafeUrl(IMG_COMMERCIAL, IMG_HERO),
      area: 'Gulshan Avenue',
      headline: 'Signature Addresses That Endure.',
      quote: '“Every Taqwa Realtor home and landmark floor vetted with complete care.”',
    },
    {
      id: 'slide-6',
      image: sanitizeSafeUrl(IMG_CTA, IMG_HERO),
      area: 'Bashundhara R/A',
      headline: 'Evening Light, Peaceful Spaces.',
      quote: '“Trusted guidance from your first private viewing to final handover.”',
    },
  ];

  const activeSlide = heroSlides[heroIndex] || heroSlides[0];

  // Continuous Hero Slideshow
  useEffect(() => {
    if (heroPaused) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % heroSlides.length);
    }, 4400);
    return () => window.clearInterval(timer);
  }, [heroPaused, heroSlides.length]);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.editorial-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 20, opacity: 0.92 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          },
        );
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const publicProps = properties.filter((p) => ['Available', 'Sold', 'Rented'].includes(p.status));

  const carouselProps = publicProps
    .filter((p) => p.isPremium || p.isFeatured)
    .slice(0, 7);
  const wheelItems = carouselProps.length >= 3 ? carouselProps : publicProps.slice(0, 6);

  const featuredList = publicProps.filter((p) => p.status === 'Available').slice(0, 6);

  const showcaseProperty =
    publicProps.find((p) => {
      if (selectedShowcaseCategory === 'Commercial') {
        return ['Commercial Space', 'Office', 'Building'].includes(p.category);
      }
      if (selectedShowcaseCategory === 'Apartment') {
        return (
          p.category === 'Apartment' ||
          p.category === 'Residential Flat' ||
          p.category === 'Luxury Residence'
        );
      }
      return p.category === selectedShowcaseCategory;
    }) || publicProps[0];

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const bentoHighlightA = publicProps[0];
  const bentoHighlightB = publicProps[1] || publicProps[0];
  const bentoHighlightC = publicProps[2] || publicProps[0];
  const bentoHighlightD =
    publicProps.find((p) => p.category === 'Land') || publicProps[3] || publicProps[0];

  // Show first 5 simultaneously in the Hero bottom filmstrip
  const simultaneousStripSlides = heroSlides.slice(0, 5);

  return (
    <div ref={rootRef} className="bg-[#18221B] text-[#F5F3ED]">
      {/* A. CONTINUOUS MULTI-SLIDE LUXURY HERO */}
      <section className="px-3 pt-[142px] pb-10 sm:px-6 sm:pt-[152px] lg:px-8 lg:pt-[116px] sm:pb-14">
        <div className="mx-auto max-w-[1440px]">
          <div
            onMouseEnter={() => setHeroPaused(true)}
            onMouseLeave={() => setHeroPaused(false)}
            className="relative flex min-h-[540px] sm:min-h-[610px] lg:min-h-[76vh] flex-col justify-end overflow-hidden rounded-2xl sm:rounded-3xl border border-white/12 bg-[#222E25] shadow-[0_24px_60px_rgba(6,10,7,0.55)]"
          >
            {/* Continuous Sliding Background Images */}
            <AnimatePresence mode="sync" initial={false}>
              <motion.img
                key={activeSlide.id}
                src={sanitizeSafeUrl(activeSlide.image, IMG_HERO)}
                alt={activeSlide.headline}
                referrerPolicy="no-referrer"
                initial={{ opacity: 0, scale: 1.07 }}
                animate={{ opacity: 1, scale: 1.01 }}
                exit={{ opacity: 0 }}
                transition={{
                  opacity: { duration: 1.05, ease: 'easeInOut' },
                  scale: { duration: 6, ease: 'easeOut' },
                }}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            </AnimatePresence>

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#18221B]/95 via-[#18221B]/60 to-black/30" />

            {/* Subtle Hotspots (Large Desktop Outer Zones) */}
            <div className="hidden xl:block">
              <button
                type="button"
                onClick={() =>
                  setActiveHotspot((v) => (v === 'pavilion' ? null : 'pavilion'))
                }
                aria-label="Show living room note"
                className="group absolute left-[14%] top-[24%] z-20 flex items-center gap-2.5 cursor-pointer"
              >
                <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-white/95 shadow-lg">
                  <span className="hotspot-pulse absolute inset-0 rounded-full bg-white/60" />
                  <span className="h-2 w-2 rounded-full bg-[#18221B]" />
                </span>
                {activeHotspot === 'pavilion' && (
                  <span className="rounded-lg liquid-glass px-3 py-1.5 text-[11px] font-medium text-white">
                    Open Living Space
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveHotspot((v) => (v === 'terrace' ? null : 'terrace'))
                }
                aria-label="Show balcony note"
                className="group absolute right-[14%] top-[28%] z-20 flex items-center gap-2.5 cursor-pointer"
              >
                {activeHotspot === 'terrace' && (
                  <span className="rounded-lg liquid-glass px-3 py-1.5 text-[11px] font-medium text-white">
                    Lake View Balcony
                  </span>
                )}
                <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-white/95 shadow-lg">
                  <span className="hotspot-pulse absolute inset-0 rounded-full bg-white/60" />
                  <span className="h-2 w-2 rounded-full bg-[#18221B]" />
                </span>
              </button>
            </div>

            {/* Foreground Quote + Headline + Primary CTA + 5-Slide Live Strip */}
            <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-5 pt-20 sm:px-8 sm:pb-7">
              <div className="mx-auto max-w-4xl text-center">
                <motion.div
                  key={activeSlide.id}
                  initial={{ opacity: 0.4, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B99B65] drop-shadow-sm">
                    Taqwa Realtor Ltd. · {activeSlide.area}
                  </p>
                  <h1 className="mt-2.5 font-sans text-3xl font-bold uppercase tracking-tight leading-[1.02] text-[#F5F3ED] sm:text-5xl lg:text-[4.1rem] text-balance drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)]">
                    {activeSlide.headline}
                  </h1>
                  <p className="mx-auto mt-3 max-w-2xl font-serif text-base italic text-[#F5F3ED]/95 sm:text-xl drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
                    {activeSlide.quote}
                  </p>
                </motion.div>

                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setFilters(DEFAULT_FILTERS);
                      navigate('/properties');
                    }}
                    className="inline-flex items-center gap-2 rounded-full px-7 py-3 sm:px-8 sm:py-3.5 text-xs sm:text-sm font-semibold tracking-wide liquid-glass-pill cursor-pointer"
                  >
                    <span>Browse Properties</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Simultaneous 5-Image Continuous Preview Strip */}
              <div
                aria-label="Featured Architectural Slides"
                className="mt-6 grid grid-cols-5 gap-2 sm:gap-3"
              >
                {simultaneousStripSlides.map((slide, idx) => {
                  const isCurrent = heroIndex % simultaneousStripSlides.length === idx;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setHeroIndex(idx)}
                      className={`group relative flex items-center gap-2.5 overflow-hidden rounded-xl p-1.5 sm:p-2 text-left transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-white/22 border border-[#B99B65] shadow-lg'
                          : 'bg-black/30 border border-white/15 hover:bg-white/14'
                      }`}
                    >
                      <div className="h-9 sm:h-11 w-full md:w-14 shrink-0 overflow-hidden rounded-lg">
                        <img
                          src={sanitizeSafeUrl(slide.image, IMG_HERO)}
                          alt={slide.area}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="hidden md:block min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#B99B65] tabular-nums">
                          0{idx + 1}
                        </p>
                        <p className="truncate text-[11px] font-medium text-[#F5F3ED]">
                          {slide.area}
                        </p>
                      </div>
                      {isCurrent && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-0.5 bg-[#B99B65]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Filter Button Only by Default */}
          <div className="mt-5 flex flex-col items-center">
            <button
              type="button"
              onClick={() => setShowHeroFilters((v) => !v)}
              aria-expanded={showHeroFilters}
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold liquid-glass text-[#F5F3ED] hover:bg-white/18 transition-all cursor-pointer"
            >
              {showHeroFilters ? (
                <>
                  <X className="h-4 w-4 text-[#B99B65]" />
                  <span>Hide Filters</span>
                </>
              ) : (
                <>
                  <SlidersHorizontal className="h-4 w-4 text-[#B99B65]" />
                  <span>Filters</span>
                </>
              )}
            </button>

            <AnimatePresence>
              {showHeroFilters && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="mt-4 w-full"
                >
                  <PropertySearchPanel compact={false} darkSurface />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* B. LATEST HOMES — RESPONSIVE CHECKERBOARD GRID */}
      <section className="editorial-reveal bg-[#233026] py-14 sm:py-20 border-y border-white/8">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-sans text-3xl font-semibold uppercase tracking-tight leading-[1.02] text-[#F5F3ED] sm:text-5xl">
              Latest
              <br />
              Homes
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setFilterBarOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full liquid-glass px-4 py-2 text-xs font-semibold text-[#F5F3ED] hover:bg-white/18 transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#B99B65]" />
                <span>Filters</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilters(DEFAULT_FILTERS);
                  navigate('/properties');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C5D0C4] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>See All ({publicProps.length})</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#B99B65]" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
            {bentoHighlightA && (
              <button
                type="button"
                onClick={() => navigate(`/properties/${bentoHighlightA.slug}`)}
                onMouseMove={handleMouseMove}
                className="mouse-sheen-card group relative flex aspect-square flex-col justify-between bg-[#2D3B30] p-4 sm:p-6 text-left transition-colors hover:bg-[#344438] cursor-pointer"
              >
                <div>
                  <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#B99B65]">
                    {bentoHighlightA.location}
                  </p>
                  <p className="mt-1.5 sm:mt-2 font-sans text-sm sm:text-lg font-medium leading-snug text-[#F5F3ED]">
                    {bentoHighlightA.category}
                  </p>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <span className="text-[11px] sm:text-xs text-[#C5D0C4] line-clamp-2 max-w-[82%]">
                    {bentoHighlightA.title}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#F5F3ED]/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </button>
            )}

            {bentoHighlightA && (
              <button
                type="button"
                onClick={() => navigate(`/properties/${bentoHighlightA.slug}`)}
                className="group relative aspect-square overflow-hidden bg-[#18221B] cursor-pointer"
              >
                <img
                  src={sanitizeSafeUrl(bentoHighlightA.coverImage, IMG_HERO)}
                  alt={bentoHighlightA.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </button>
            )}

            {bentoHighlightB && (
              <button
                type="button"
                onClick={() => navigate(`/properties/${bentoHighlightB.slug}`)}
                onMouseMove={handleMouseMove}
                className="mouse-sheen-card group relative flex aspect-square flex-col justify-between bg-[#2D3B30] p-4 sm:p-6 text-left transition-colors hover:bg-[#344438] cursor-pointer"
              >
                <div>
                  <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#B99B65]">
                    {bentoHighlightB.location}
                  </p>
                  <p className="mt-1.5 sm:mt-2 font-sans text-sm sm:text-lg font-medium leading-snug text-[#F5F3ED]">
                    {bentoHighlightB.category}
                  </p>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <span className="text-[11px] sm:text-xs text-[#C5D0C4] line-clamp-2 max-w-[82%]">
                    {bentoHighlightB.title}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#F5F3ED]/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </button>
            )}

            {bentoHighlightB && (
              <button
                type="button"
                onClick={() => navigate(`/properties/${bentoHighlightB.slug}`)}
                className="group relative aspect-square overflow-hidden bg-[#18221B] cursor-pointer"
              >
                <img
                  src={sanitizeSafeUrl(bentoHighlightB.coverImage, IMG_HERO)}
                  alt={bentoHighlightB.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </button>
            )}

            {bentoHighlightC && (
              <button
                type="button"
                onClick={() => navigate(`/properties/${bentoHighlightC.slug}`)}
                className="group relative aspect-square overflow-hidden bg-[#18221B] cursor-pointer"
              >
                <img
                  src={sanitizeSafeUrl(bentoHighlightC.coverImage, IMG_HERO)}
                  alt={bentoHighlightC.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </button>
            )}

            {bentoHighlightC && (
              <button
                type="button"
                onClick={() => navigate(`/properties/${bentoHighlightC.slug}`)}
                onMouseMove={handleMouseMove}
                className="mouse-sheen-card group relative flex aspect-square flex-col justify-between bg-[#2D3B30] p-4 sm:p-6 text-left transition-colors hover:bg-[#344438] cursor-pointer"
              >
                <div>
                  <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#B99B65]">
                    {bentoHighlightC.location}
                  </p>
                  <p className="mt-1.5 sm:mt-2 font-sans text-sm sm:text-lg font-medium leading-snug text-[#F5F3ED]">
                    {bentoHighlightC.category}
                  </p>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <span className="text-[11px] sm:text-xs text-[#C5D0C4] line-clamp-2 max-w-[82%]">
                    {bentoHighlightC.title}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#F5F3ED]/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </button>
            )}

            {bentoHighlightD && (
              <button
                type="button"
                onClick={() => navigate(`/properties/${bentoHighlightD.slug}`)}
                className="group relative aspect-square overflow-hidden bg-[#18221B] cursor-pointer"
              >
                <img
                  src={sanitizeSafeUrl(bentoHighlightD.coverImage, IMG_HERO)}
                  alt={bentoHighlightD.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </button>
            )}

            {bentoHighlightD && (
              <button
                type="button"
                onClick={() => navigate(`/properties/${bentoHighlightD.slug}`)}
                onMouseMove={handleMouseMove}
                className="mouse-sheen-card group relative flex aspect-square flex-col justify-between bg-[#2D3B30] p-4 sm:p-6 text-left transition-colors hover:bg-[#344438] cursor-pointer"
              >
                <div>
                  <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#B99B65]">
                    {bentoHighlightD.location}
                  </p>
                  <p className="mt-1.5 sm:mt-2 font-sans text-sm sm:text-lg font-medium leading-snug text-[#F5F3ED]">
                    {bentoHighlightD.category}
                  </p>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <span className="text-[11px] sm:text-xs text-[#C5D0C4] line-clamp-2 max-w-[82%]">
                    {bentoHighlightD.title}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#F5F3ED]/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* C. 3D PICTURE CAROUSEL — TOP HOMES */}
      <section className="editorial-reveal bg-[#141D17] py-14 sm:py-20 border-b border-white/8">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B99B65]">
                Photo Showcase
              </p>
              <h2 className="mt-1.5 font-serif text-3xl font-medium text-[#F5F3ED] sm:text-4xl">
                Top Picks in Dhaka
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setFilterBarOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full liquid-glass px-4 py-2 text-xs font-semibold text-[#F5F3ED] hover:bg-white/18 transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#B99B65]" />
                <span>Filters</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilters({ ...DEFAULT_FILTERS, premiumOnly: true });
                  navigate('/properties?type=premium');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B99B65] hover:text-white transition-colors cursor-pointer"
              >
                <span>See Top Picks</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <RotatingWheelCarousel properties={wheelItems} />
        </div>
      </section>

      {/* D. TRUSTED SERVICE — 2x2 METRICS */}
      <section className="editorial-reveal mx-auto max-w-[1440px] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h2 className="font-sans text-3xl font-semibold uppercase tracking-tight leading-[1.02] text-[#F5F3ED] sm:text-5xl">
            Trusted
            <br />
            Service.
          </h2>
          <p className="max-w-xs text-xs leading-relaxed text-[#C5D0C4]">
            Helping Dhaka families, buyers, and renters find verified properties with clear pricing.
          </p>
        </div>

        <div className="grid grid-cols-1 border-y border-white/14 sm:grid-cols-2">
          {[
            {
              label: 'Years in Business',
              caption: 'Helping buyers, sellers, and renters across Dhaka.',
              value: '18',
              to: '/about',
            },
            {
              label: 'Dhaka Areas',
              caption: 'Homes, offices, and land plots in top city areas.',
              value: '09',
              to: '/properties',
            },
            {
              label: 'Checked Papers',
              caption: 'Every property is reviewed before it goes live.',
              value: '100%',
              to: '/properties',
            },
            {
              label: 'Ad Plans',
              caption: 'Simple ways to post and promote your property.',
              value: '04',
              to: '/advertise',
            },
          ].map((stat, idx) => (
            <button
              key={stat.label}
              type="button"
              onClick={() => navigate(stat.to)}
              className={`group flex flex-col justify-between p-6 sm:p-8 text-left transition-colors hover:bg-[#222E25] cursor-pointer sm:min-h-[200px] ${
                idx % 2 === 0 ? 'sm:border-r border-white/14' : ''
              } ${
                idx < 2
                  ? 'border-b border-white/14'
                  : idx === 2
                  ? 'border-b sm:border-b-0 border-white/14'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#C5D0C4]">
                <span>{stat.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#B99B65] transition-transform group-hover:translate-x-0.5" />
              </div>

              <div className="mt-8 sm:mt-10 flex items-end justify-between gap-6">
                <p className="max-w-[210px] text-[11px] leading-relaxed text-[#C5D0C4]/80">
                  {stat.caption}
                </p>
                <span className="font-sans text-4xl sm:text-6xl font-light tracking-tight text-[#F5F3ED] tabular-nums">
                  {stat.value}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* E. FEATURED HOMES */}
      <section className="editorial-reveal mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-serif text-3xl font-medium text-[#F5F3ED] sm:text-4xl">
            Featured Homes
          </h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFilterBarOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full liquid-glass px-4 py-2 text-xs font-semibold text-[#F5F3ED] hover:bg-white/18 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#B99B65]" />
              <span>Filters</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/properties')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B99B65] hover:text-white transition-colors cursor-pointer"
            >
              <span>See All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featuredList.map((prop) => (
            <PropertyCard key={prop.id} property={prop} variant="editorial" />
          ))}
        </div>
      </section>

      {/* F. QUIET SPACE BANNER */}
      <section className="editorial-reveal relative flex min-h-[46vh] sm:min-h-[52vh] items-center justify-center overflow-hidden bg-[#141D17] px-4 py-20 sm:py-24 text-center">
        <img
          src={sanitizeSafeUrl(siteContent.ctaImage, IMG_CTA)}
          alt="Quiet glass home in Dhaka at dusk"
          loading="lazy"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#18221B]/70 via-[#18221B]/35 to-[#18221B]/80" />

        <div className="relative z-10 max-w-2xl">
          <h2 className="font-sans text-4xl font-bold uppercase tracking-tight leading-[0.95] text-[#F5F3ED] sm:text-6xl">
            Quiet
            <br />
            Space
          </h2>
          <p className="mx-auto mt-5 max-w-sm text-xs leading-relaxed text-[#C5D0C4]">
            Bright homes built with natural light, open space, and privacy.
          </p>
        </div>
      </section>

      {/* G. PROPERTY TYPES SWITCHER (Fixed: Zero overflow-x-auto scrollbar bug!) */}
      <section className="editorial-reveal bg-[#263329] py-16 sm:py-22 border-y border-white/8">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <h2 className="font-sans text-3xl font-semibold uppercase tracking-tight leading-[1.02] text-[#F5F3ED] sm:text-5xl">
            Property
            <br />
            Types.
          </h2>

          <div className="mt-8 sm:mt-10 grid grid-cols-1 items-start gap-8 lg:gap-10 lg:grid-cols-12">
            <div className="lg:col-span-3 flex flex-wrap lg:flex-col gap-x-5 gap-y-2.5">
              {CATEGORY_TABS.map((cat) => {
                const active = selectedShowcaseCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedShowcaseCategory(cat.id)}
                    className={`inline-flex items-center gap-2 text-left text-sm whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'text-[#F5F3ED] font-semibold'
                        : 'text-[#C5D0C4]/55 font-medium hover:text-[#C5D0C4]'
                    }`}
                  >
                    {active && <ArrowRight className="h-3.5 w-3.5 text-[#B99B65]" />}
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            {showcaseProperty && (
              <div className="lg:col-span-9">
                <div
                  onClick={() => navigate(`/properties/${showcaseProperty.slug}`)}
                  className="group cursor-pointer overflow-hidden rounded-2xl bg-[#18221B] border border-white/10"
                >
                  <div className="aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden">
                    <img
                      src={sanitizeSafeUrl(showcaseProperty.coverImage, IMG_HERO)}
                      alt={showcaseProperty.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#C5D0C4]">
                    <MapPin className="h-3.5 w-3.5 text-[#B99B65]" />
                    <span>{showcaseProperty.location}, Dhaka</span>
                  </span>
                  <h3 className="font-sans text-base font-medium text-[#F5F3ED]">
                    {showcaseProperty.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => navigate(`/properties/${showcaseProperty.slug}`)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5F3ED] hover:text-[#B99B65] transition-colors cursor-pointer"
                  >
                    <span>View Details</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* H. LIVE GOOGLE MAPS DHAKA EXPLORER */}
      <section className="editorial-reveal mx-auto max-w-[1440px] px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B99B65]">
              Dhaka Map
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium text-[#F5F3ED] sm:text-4xl">
              Find Homes on Map
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="max-w-xs text-xs text-[#C5D0C4]">
              Click any price pin or area to view homes, offices, and land.
            </p>
            <button
              type="button"
              onClick={() => setFilterBarOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full liquid-glass px-4 py-2 text-xs font-semibold text-[#F5F3ED] hover:bg-white/18 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#B99B65]" />
              <span>Filters</span>
            </button>
          </div>
        </div>

        <DhakaMapExplorer />
      </section>

      {/* I. FINAL CONTACT CTA */}
      <section className="border-t border-white/10 bg-[#141D17] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B99B65]">
              {siteContent.tagline}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium text-[#F5F3ED] sm:text-5xl">
              {siteContent.ctaHeadline}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="rounded-full px-7 py-3.5 text-xs font-semibold liquid-glass-pill cursor-pointer"
            >
              Contact Us
            </button>
            <button
              type="button"
              onClick={() => navigate('/advertise')}
              className="rounded-full liquid-glass px-6 py-3.5 text-xs font-semibold text-[#F5F3ED] hover:bg-white/20 cursor-pointer"
            >
              Post an Ad
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
