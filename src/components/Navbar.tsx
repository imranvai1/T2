import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart,
  Menu,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TaqwaLogo } from './TaqwaLogo';
import { DEFAULT_FILTERS } from '../utils/propertyFilters';

type TopSegment = 'sale' | 'rent' | 'commercial' | 'lands' | 'ads';

const SEGMENTS: Array<{ id: TopSegment; label: string }> = [
  { id: 'sale', label: 'Sale' },
  { id: 'rent', label: 'Rent' },
  { id: 'commercial', label: 'Commercial' },
  { id: 'lands', label: 'Lands' },
  { id: 'ads', label: 'Ads' },
];

export const Navbar: React.FC = () => {
  const {
    currentPath,
    navigate,
    firebaseUser,
    userProfile,
    isStaff,
    signIn,
    wishlistIds,
    filters,
    setFilters,
    setSearchOverlayOpen,
  } = useApp();

  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isHome = currentPath === '/' || currentPath.startsWith('/?');
  const isAdminRoute = currentPath.startsWith('/admin');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (isAdminRoute) return null;

  const activeSegment: TopSegment | null = (() => {
    if (currentPath.startsWith('/advertise')) return 'ads';
    if (filters.category === 'Land' || currentPath.includes('type=lands')) return 'lands';
    if (
      filters.category === 'Commercial' ||
      filters.category === 'Commercial Space' ||
      filters.category === 'Office' ||
      filters.category === 'Building' ||
      currentPath.includes('type=commercial')
    ) {
      return 'commercial';
    }
    if (filters.listingType === 'Rent' || currentPath.includes('type=rent')) return 'rent';
    if (filters.listingType === 'Sale' || currentPath.includes('type=sale')) return 'sale';
    return null;
  })();

  const handleSegmentSelect = (seg: TopSegment) => {
    setDrawerOpen(false);
    if (seg === 'ads') {
      navigate('/advertise');
      return;
    }
    if (seg === 'sale') {
      setFilters({ ...DEFAULT_FILTERS, listingType: 'Sale' });
      navigate('/properties?type=sale');
    } else if (seg === 'rent') {
      setFilters({ ...DEFAULT_FILTERS, listingType: 'Rent' });
      navigate('/properties?type=rent');
    } else if (seg === 'commercial') {
      setFilters({ ...DEFAULT_FILTERS, category: 'Commercial' });
      navigate('/properties?type=commercial');
    } else {
      setFilters({ ...DEFAULT_FILTERS, category: 'Land' });
      navigate('/properties?type=lands');
    }
  };

  const overHero = isHome && !scrolled;

  const drawerLinks = [
    { label: 'Home', onClick: () => { setDrawerOpen(false); navigate('/'); } },
    {
      label: 'All Properties',
      onClick: () => {
        setDrawerOpen(false);
        setFilters(DEFAULT_FILTERS);
        navigate('/properties');
      },
    },
    {
      label: 'Featured Homes',
      onClick: () => {
        setDrawerOpen(false);
        setFilters({ ...DEFAULT_FILTERS, premiumOnly: true });
        navigate('/properties?type=premium');
      },
    },
    { label: 'Post an Ad', onClick: () => { setDrawerOpen(false); navigate('/advertise'); } },
    { label: 'About Us', onClick: () => { setDrawerOpen(false); navigate('/about'); } },
    { label: 'Contact Us', onClick: () => { setDrawerOpen(false); navigate('/contact'); } },
  ];

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${
          overHero
            ? 'py-4 sm:py-5'
            : 'py-3 bg-[#18221B]/86 backdrop-blur-xl border-b border-white/10 shadow-[0_10px_34px_rgba(8,14,10,0.38)]'
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Mark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setFilters(DEFAULT_FILTERS);
              navigate('/');
            }}
            aria-label="Taqwa Realtor Ltd. Home"
            className="shrink-0 origin-left scale-90 sm:scale-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B99B65]"
          >
            <TaqwaLogo variant="light" />
          </a>

          {/* Zone 2: Double-Size Fluid Liquid-Glass Hover Bar (Desktop 1024px+) */}
          <nav
            aria-label="Property Categories"
            className="hidden lg:flex items-center gap-1 rounded-full p-2 liquid-glass"
          >
            {SEGMENTS.map((seg) => {
              const isActive = activeSegment === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => handleSegmentSelect(seg.id)}
                  className={`relative rounded-full px-6 py-3 xl:px-9 xl:py-3.5 text-sm xl:text-base font-semibold tracking-wide transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-[#18221B]'
                      : 'text-[#F5F3ED]/92 hover:text-white hover:bg-white/12'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="top-liquid-capsule"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white/95 shadow-[inset_0_1px_0_rgba(255,255,255,1),0_6px_18px_rgba(0,0,0,0.22)]"
                    />
                  )}
                  <span className="relative z-10">{seg.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Minimal Controls (Quick Search + Menu Drawer) */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOverlayOpen(true)}
              aria-label="Quick property search"
              className="inline-flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full liquid-glass text-[#F5F3ED] hover:bg-white/20 transition-colors cursor-pointer"
            >
              <Search className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-white/94 text-[#18221B] shadow-[0_8px_24px_rgba(8,14,10,0.28)] hover:bg-white transition-transform hover:scale-[1.03] cursor-pointer"
            >
              <Menu className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Fluid Liquid-Glass Strip (< 1024px) */}
        <div className="mt-2.5 flex lg:hidden justify-center px-3">
          <div className="no-scrollbar inline-flex items-center gap-0.5 rounded-full p-1.5 liquid-glass max-w-full overflow-x-auto">
            {SEGMENTS.map((seg) => {
              const isActive = activeSegment === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => handleSegmentSelect(seg.id)}
                  className={`relative rounded-full px-3.5 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isActive ? 'text-[#18221B]' : 'text-[#F5F3ED]/92'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mobile-liquid-capsule"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white/95 shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{seg.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Slide-out Menu Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Drawer"
            className="fixed inset-0 z-50 flex justify-end bg-[#101812]/70 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-[min(360px,90vw)] flex-col justify-between bg-[#18221B] border-l border-white/12 p-7 text-[#F5F3ED] shadow-2xl overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between border-b border-white/10 pb-5">
                  <TaqwaLogo variant="light" />
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Close navigation menu"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/8 text-[#F5F3ED] hover:bg-white/15 cursor-pointer"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>

                {/* Quick Categories inside Drawer */}
                <div className="mt-6 grid grid-cols-2 gap-2">
                  {SEGMENTS.map((seg) => (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => handleSegmentSelect(seg.id)}
                      className={`rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                        activeSegment === seg.id
                          ? 'bg-[#F5F3ED] text-[#18221B]'
                          : 'bg-white/6 text-[#F5F3ED]/85 hover:bg-white/12'
                      }`}
                    >
                      {seg.label}
                    </button>
                  ))}
                </div>

                <div className="mt-6 space-y-1 border-t border-white/10 pt-5">
                  {drawerLinks.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.onClick}
                      className="w-full rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[#F5F3ED]/90 hover:bg-white/8 hover:text-white transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-8 space-y-2.5 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate('/account?tab=wishlist');
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-white/12 bg-white/5 px-4 py-3 text-xs font-medium text-[#F5F3ED] hover:bg-white/10 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Heart className="h-4 w-4 text-[#B99B65]" />
                    <span>Saved Homes</span>
                  </span>
                  <span className="rounded-full bg-[#B99B65] px-2 py-0.5 text-[10px] font-bold text-[#18221B] tabular-nums">
                    {wishlistIds.length}
                  </span>
                </button>

                {isStaff && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/admin');
                    }}
                    className="flex w-full items-center gap-2 rounded-xl bg-[#263329] border border-[#B99B65]/40 px-4 py-3 text-xs font-semibold text-[#F5F3ED] hover:bg-[#2F3E33] cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#B99B65]" />
                    <span>Admin Panel</span>
                  </button>
                )}

                {firebaseUser ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/account');
                    }}
                    className="flex w-full items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-xs font-medium text-[#F5F3ED] hover:bg-white/10 cursor-pointer"
                  >
                    <User className="h-4 w-4 text-[#B99B65]" />
                    <span className="truncate">
                      {userProfile?.displayName || firebaseUser.displayName || 'My Account'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      signIn();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-xs font-medium text-[#F5F3ED] hover:bg-white/10 cursor-pointer"
                  >
                    <User className="h-4 w-4 text-[#B99B65]" />
                    <span>Sign In with Google</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate('/advertise');
                  }}
                  className="w-full rounded-full bg-[#F5F3ED] px-4 py-3 text-xs font-semibold text-[#18221B] hover:bg-white transition-colors cursor-pointer"
                >
                  Post Property Ad
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
