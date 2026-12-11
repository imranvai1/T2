import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Layers,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Share2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PropertyLocationMap } from '../components/PropertyLocationMap';
import { PropertyCard } from '../components/PropertyCard';
import { submitPropertyInquiry } from '../services/firestoreService';
import {
  buildWhatsAppHref,
  formatArea,
  formatBdtExact,
  formatBdtPrice,
  formatDhakaDate,
} from '../utils/formatters';
import { sanitizeSafeUrl, validateInquiryInput } from '../utils/validation';
import { IMG_HERO } from '../data/seedData';

interface PropertyDetailPageProps {
  slug: string;
}

export const PropertyDetailPage: React.FC<PropertyDetailPageProps> = ({ slug }) => {
  const {
    properties,
    navigate,
    wishlistIds,
    toggleWishlist,
    siteContent,
    firebaseUser,
    userProfile,
    pushToast,
  } = useApp();

  const property = properties.find((p) => p.slug === slug || p.id === slug);

  const [mediaTab, setMediaTab] = useState<'photos' | 'floorplan' | 'map'>('photos');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [inqName, setInqName] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqVisitDate, setInqVisitDate] = useState('');
  const [inqMessage, setInqMessage] = useState('');
  const [inqErrors, setInqErrors] = useState<Record<string, string>>({});
  const [submittingInq, setSubmittingInq] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    setActivePhotoIndex(0);
    setSubmittedSuccess(false);
    setInqErrors({});
    if (property) {
      setInqMessage(
        `I would like to schedule a private viewing for "${property.title}" (${property.location}).`,
      );
    }
  }, [slug, property]);

  useEffect(() => {
    if (userProfile) {
      setInqName((prev) => prev || userProfile.displayName || '');
      setInqEmail((prev) => prev || userProfile.email || '');
      setInqPhone((prev) => prev || userProfile.phone || '');
    }
  }, [userProfile]);

  const photos = property
    ? Array.from(
        new Set(
          [property.coverImage, ...(property.galleryImages || [])]
            .map((url) => sanitizeSafeUrl(url))
            .filter(Boolean),
        ),
      )
    : [];
  if (property && photos.length === 0) {
    photos.push(IMG_HERO);
  }

  useEffect(() => {
    if (!lightboxOpen || photos.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') {
        setActivePhotoIndex((i) => (i + 1) % photos.length);
      }
      if (e.key === 'ArrowLeft') {
        setActivePhotoIndex((i) => (i - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, photos.length]);

  if (!property) {
    return (
      <div className="min-h-screen bg-[#18221B] pt-36 pb-20 px-4 text-[#F5F3ED]">
        <div className="mx-auto max-w-2xl rounded-2xl border border-white/12 bg-[#222E25] p-12 text-center">
          <h1 className="font-serif text-3xl font-medium">Property Not Found</h1>
          <p className="mt-3 text-xs text-[#C5D0C4]">
            This residence may have been archived or its listing URL has changed.
          </p>
          <button
            type="button"
            onClick={() => navigate('/properties')}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#F5F3ED] px-6 py-2.5 text-xs font-semibold text-[#18221B]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Portfolio</span>
          </button>
        </div>
      </div>
    );
  }

  const safePhotoIndex = activePhotoIndex < photos.length ? activePhotoIndex : 0;
  const safeFloorPlanUrl = sanitizeSafeUrl(property.floorPlanUrl);
  const saved = wishlistIds.includes(property.id);
  const pricePerSqft = property.sqft > 0 ? Math.round(property.priceBdt / property.sqft) : 0;

  const similarProperties = properties
    .filter(
      (p) =>
        p.id !== property.id &&
        ['Available', 'Sold', 'Rented'].includes(p.status) &&
        (p.location === property.location || p.category === property.category),
    )
    .slice(0, 3);

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      pushToast('Property link copied to clipboard.', 'success');
    } catch {
      pushToast('Share URL ready in your browser address bar.', 'info');
    }
  };

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateInquiryInput({
      name: inqName,
      phone: inqPhone,
      email: inqEmail,
      message: inqMessage,
    });
    if (!check.valid) {
      setInqErrors(check.errors);
      return;
    }
    setInqErrors({});
    setSubmittingInq(true);
    try {
      await submitPropertyInquiry({
        propertyId: property.id,
        propertyTitle: property.title,
        propertySlug: property.slug,
        inquiryType: 'Property',
        submitterUid: firebaseUser?.uid,
        name: inqName.trim(),
        phone: inqPhone.trim(),
        email: inqEmail.trim(),
        preferredVisitDate: inqVisitDate || undefined,
        message: inqMessage.trim(),
      });
      setSubmittedSuccess(true);
      pushToast('Viewing inquiry submitted. Our Dhaka advisory desk will reach out shortly.', 'success');
    } catch {
      pushToast('Unable to submit inquiry right now. Please try WhatsApp or phone.', 'error');
    } finally {
      setSubmittingInq(false);
    }
  };

  const whatsappUrl = buildWhatsAppHref(
    property.agentPhone || siteContent.whatsapp,
    `Assalamu Alaikum, I am interested in "${property.title}" (${property.address}) listed at ${formatBdtPrice(property.priceBdt, property.listingType)} on Taqwa Realtor Ltd.`,
  );

  return (
    <div className="min-h-screen bg-[#18221B] pt-[142px] sm:pt-[152px] lg:pt-[116px] pb-20 text-[#F5F3ED]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        {/* Top Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
          <button
            type="button"
            onClick={() => navigate('/properties')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#C5D0C4] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Portfolio</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyShare}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-medium text-[#F5F3ED] hover:bg-white/15 transition-colors cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share</span>
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(property.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                saved
                  ? 'border-[#B99B65] bg-[#B99B65] text-[#18221B] font-semibold'
                  : 'border-white/15 bg-white/8 text-[#F5F3ED] hover:bg-white/15'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-[#18221B]' : ''}`} />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>

        {/* Title & BDT Pricing Header */}
        <div className="mb-8 flex flex-col justify-between gap-6 rounded-2xl border border-white/10 bg-[#222E25] p-6 sm:p-8 lg:flex-row lg:items-end">
          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B99B65]">
              {property.status} · {property.listingType} · {property.category}
            </p>
            <h1 className="font-serif text-3xl font-medium leading-tight text-[#F5F3ED] sm:text-5xl">
              {property.title}
            </h1>
            <p className="flex items-center gap-2 text-xs text-[#C5D0C4]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B99B65]" />
              <span>
                {property.address} · {property.location}, Dhaka
              </span>
            </p>
          </div>

          <div className="lg:text-right">
            <p className="font-serif text-3xl font-semibold text-[#F5F3ED] sm:text-4xl tabular-nums">
              {formatBdtPrice(property.priceBdt, property.listingType)}
            </p>
            <p className="mt-1 text-xs text-[#C5D0C4] tabular-nums">
              {formatBdtExact(property.priceBdt)}
              {property.listingType === 'Sale' && pricePerSqft > 0
                ? ` · ৳${new Intl.NumberFormat('en-IN').format(pricePerSqft)} / sq ft`
                : ''}
            </p>
          </div>
        </div>

        {/* Media Stage Tabs: Photography / Floor Plan / Google Map (Zero 3D models) */}
        <div className="mb-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full border border-white/12 bg-[#222E25] p-1">
              <button
                type="button"
                onClick={() => setMediaTab('photos')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  mediaTab === 'photos'
                    ? 'bg-[#F5F3ED] text-[#18221B]'
                    : 'text-[#C5D0C4] hover:text-white'
                }`}
              >
                Photography ({photos.length})
              </button>
              <button
                type="button"
                onClick={() => setMediaTab('floorplan')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  mediaTab === 'floorplan'
                    ? 'bg-[#F5F3ED] text-[#18221B]'
                    : 'text-[#C5D0C4] hover:text-white'
                }`}
              >
                Floor Plan
              </button>
              <button
                type="button"
                onClick={() => setMediaTab('map')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  mediaTab === 'map'
                    ? 'bg-[#F5F3ED] text-[#18221B]'
                    : 'text-[#C5D0C4] hover:text-white'
                }`}
              >
                Google Map
              </button>
            </div>

            {mediaTab === 'photos' && (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-medium text-[#F5F3ED] hover:bg-white/15 cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Fullscreen</span>
              </button>
            )}
          </div>

          {mediaTab === 'photos' && (
            <div className="space-y-3">
              <div
                onClick={() => setLightboxOpen(true)}
                className="relative h-[380px] sm:h-[520px] w-full cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-[#141D17]"
              >
                <img
                  src={photos[safePhotoIndex]}
                  alt={`${property.title} view ${safePhotoIndex + 1}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              {photos.length > 1 && (
                <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                  {photos.map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      className={`h-20 w-32 shrink-0 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                        idx === safePhotoIndex
                          ? 'border-[#B99B65]'
                          : 'border-transparent opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img}
                        alt={`Thumbnail ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {mediaTab === 'floorplan' && (
            <div className="rounded-2xl border border-white/10 bg-[#222E25] p-6">
              {safeFloorPlanUrl ? (
                <img
                  src={safeFloorPlanUrl}
                  alt={`${property.title} architectural floor plan`}
                  referrerPolicy="no-referrer"
                  className="mx-auto max-h-[460px] rounded-xl object-contain"
                />
              ) : (
                <div className="rounded-xl bg-[#F5F3ED] p-5">
                  <svg
                    viewBox="0 0 600 280"
                    className="w-full h-auto"
                    role="img"
                    aria-label="Architectural floor plan diagram"
                  >
                    <rect x="20" y="20" width="560" height="240" fill="#FFFFFF" stroke="#18221B" strokeWidth="3" />
                    <rect x="20" y="20" width="240" height="150" fill="none" stroke="#18221B" strokeWidth="1.5" />
                    <text x="140" y="95" textAnchor="middle" fill="#18221B" fontSize="13" fontWeight="600">
                      {property.category === 'Land' ? 'Plot Frontage Zone' : 'Living & Dining Hall'}
                    </text>
                    <rect x="20" y="170" width="240" height="90" fill="#EDEAE0" stroke="#B99B65" strokeWidth="1.5" strokeDasharray="4 4" />
                    <text x="140" y="220" textAnchor="middle" fill="#18221B" fontSize="12">
                      {property.category === 'Land' ? 'Green Setback' : 'Sky Terrace / Veranda'}
                    </text>
                    <rect x="260" y="20" width="170" height="125" fill="none" stroke="#18221B" strokeWidth="1.5" />
                    <text x="345" y="85" textAnchor="middle" fill="#18221B" fontSize="12" fontWeight="600">
                      {property.bedrooms > 0 ? 'Primary Suite' : 'Executive Zone'}
                    </text>
                    <rect x="430" y="20" width="150" height="125" fill="none" stroke="#18221B" strokeWidth="1.5" />
                    <text x="505" y="85" textAnchor="middle" fill="#18221B" fontSize="12">
                      {property.bedrooms > 1 ? `Suites (x${Math.max(1, property.bedrooms - 1)})` : 'Core Bay'}
                    </text>
                    <rect x="260" y="145" width="320" height="115" fill="none" stroke="#18221B" strokeWidth="1.5" />
                    <text x="420" y="206" textAnchor="middle" fill="#18221B" fontSize="12">
                      Service & Entry Foyer
                    </text>
                  </svg>
                </div>
              )}
            </div>
          )}

          {mediaTab === 'map' && (
            <PropertyLocationMap
              title={property.title}
              address={property.address}
              location={property.location}
              lat={property.lat}
              lng={property.lng}
            />
          )}
        </div>

        {/* Main 2-Column Content & Inquiry Sidebar */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-8">
            {/* Key Specs */}
            <div className="grid grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-[#222E25] p-6 sm:grid-cols-4">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] text-[#C5D0C4]">
                  <BedDouble className="h-3.5 w-3.5 text-[#B99B65]" />
                  <span>{property.category === 'Land' ? 'Plot Type' : 'Bedrooms'}</span>
                </p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {property.bedrooms > 0 ? property.bedrooms : property.category}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[11px] text-[#C5D0C4]">
                  <Bath className="h-3.5 w-3.5 text-[#B99B65]" />
                  <span>Bathrooms</span>
                </p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {property.bathrooms > 0 ? property.bathrooms : '—'}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[11px] text-[#C5D0C4]">
                  <Layers className="h-3.5 w-3.5 text-[#B99B65]" />
                  <span>Total Area</span>
                </p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {formatArea(property.sqft, siteContent.measurementUnit)}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[11px] text-[#C5D0C4]">
                  <Car className="h-3.5 w-3.5 text-[#B99B65]" />
                  <span>Level & Parking</span>
                </p>
                <p className="mt-1 text-sm font-semibold tabular-nums">
                  {property.parking ?? 0} Bay · {property.floorNumber || 'Prime'}
                </p>
              </div>
            </div>

            {/* Overview */}
            <section className="rounded-2xl border border-white/10 bg-[#222E25] p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-medium text-[#F5F3ED]">Overview</h2>
              <p className="mt-3 text-sm leading-7 text-[#C5D0C4] whitespace-pre-line">
                {property.description}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-5 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-[#C5D0C4]/70">Furnishing</span>
                  <p className="mt-0.5 font-semibold text-[#F5F3ED]">{property.furnishing}</p>
                </div>
                <div>
                  <span className="text-[#C5D0C4]/70">Floors</span>
                  <p className="mt-0.5 font-semibold text-[#F5F3ED]">{property.totalFloors || 10}</p>
                </div>
                <div>
                  <span className="text-[#C5D0C4]/70">Listing ID</span>
                  <p className="mt-0.5 font-mono text-[11px] text-[#F5F3ED]">{property.id}</p>
                </div>
                <div>
                  <span className="text-[#C5D0C4]/70">Updated</span>
                  <p className="mt-0.5 font-semibold text-[#F5F3ED]">{formatDhakaDate(property.updatedAt)}</p>
                </div>
              </div>
            </section>

            {/* Amenities */}
            <section className="rounded-2xl border border-white/10 bg-[#222E25] p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-medium text-[#F5F3ED]">Features & Highlights</h2>
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(property.amenities || []).map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2.5 rounded-xl border border-white/8 bg-[#18221B]/60 px-4 py-3 text-xs text-[#F5F3ED]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B99B65]" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Neighborhood Map Section (Visible directly below details too) */}
            <section className="rounded-2xl border border-white/10 bg-[#222E25] p-6 sm:p-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-serif text-2xl font-medium text-[#F5F3ED]">
                    Location in {property.location}
                  </h2>
                  <p className="mt-1 text-xs text-[#C5D0C4]">{property.address}</p>
                </div>
              </div>

              <PropertyLocationMap
                title={property.title}
                address={property.address}
                location={property.location}
                lat={property.lat}
                lng={property.lng}
              />

              {property.nearbyFacilities && property.nearbyFacilities.length > 0 && (
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {property.nearbyFacilities.map((fac) => (
                    <div
                      key={fac.name}
                      className="flex items-center justify-between rounded-xl border border-white/8 bg-[#18221B]/50 px-4 py-3"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#F5F3ED]">{fac.name}</p>
                        <p className="text-[11px] text-[#C5D0C4]/70">{fac.category}</p>
                      </div>
                      <span className="text-xs font-semibold text-[#B99B65] tabular-nums">
                        {fac.distance}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right 4 Columns: Inquiry Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="sticky top-28 rounded-2xl border border-white/12 bg-[#222E25] p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B99B65]">
                Advisory Desk
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium text-[#F5F3ED]">
                Request Private Viewing
              </h2>
              <p className="mt-1 text-xs text-[#C5D0C4]">
                {property.agentName || 'Taqwa Realtor Advisory'}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F5F3ED] px-3 py-2.5 text-xs font-semibold text-[#18221B] hover:bg-white transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={`tel:${(property.agentPhone || siteContent.phone).replace(/\s+/g, '')}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-2.5 text-xs font-semibold text-[#F5F3ED] hover:bg-white/15 transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#B99B65]" />
                  <span>Call Desk</span>
                </a>
              </div>

              {submittedSuccess ? (
                <div className="mt-6 rounded-xl border border-[#B99B65]/40 bg-[#18221B] p-5 text-center">
                  <CheckCircle2 className="mx-auto h-7 w-7 text-[#B99B65]" />
                  <h3 className="mt-2 font-serif text-xl font-medium">Inquiry Received</h3>
                  <p className="mt-1 text-xs text-[#C5D0C4]">
                    Our Dhaka advisor will respond shortly (Asia/Dhaka).
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedSuccess(false)}
                    className="mt-4 text-xs font-semibold text-[#B99B65] underline"
                  >
                    Send Another Note
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitInquiry} className="mt-6 space-y-3.5" noValidate>
                  <div>
                    <label htmlFor="inq-name" className="block text-[11px] font-medium text-[#C5D0C4] mb-1">
                      Full Name *
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      value={inqName}
                      onChange={(e) => setInqName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-white/15 bg-[#18221B] px-3 py-2.5 text-xs text-[#F5F3ED] focus:border-[#B99B65] focus:outline-none"
                    />
                    {inqErrors.name && <p className="mt-1 text-[11px] text-red-400">{inqErrors.name}</p>}
                  </div>

                  <div>
                    <label htmlFor="inq-phone" className="block text-[11px] font-medium text-[#C5D0C4] mb-1">
                      Phone / WhatsApp (+880) *
                    </label>
                    <input
                      id="inq-phone"
                      type="tel"
                      value={inqPhone}
                      onChange={(e) => setInqPhone(e.target.value)}
                      placeholder="+880 1711-000000"
                      className="w-full rounded-xl border border-white/15 bg-[#18221B] px-3 py-2.5 text-xs text-[#F5F3ED] focus:border-[#B99B65] focus:outline-none"
                    />
                    {inqErrors.phone && <p className="mt-1 text-[11px] text-red-400">{inqErrors.phone}</p>}
                  </div>

                  <div>
                    <label htmlFor="inq-email" className="block text-[11px] font-medium text-[#C5D0C4] mb-1">
                      Email *
                    </label>
                    <input
                      id="inq-email"
                      type="email"
                      value={inqEmail}
                      onChange={(e) => setInqEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full rounded-xl border border-white/15 bg-[#18221B] px-3 py-2.5 text-xs text-[#F5F3ED] focus:border-[#B99B65] focus:outline-none"
                    />
                    {inqErrors.email && <p className="mt-1 text-[11px] text-red-400">{inqErrors.email}</p>}
                  </div>

                  <div>
                    <label htmlFor="inq-date" className="block text-[11px] font-medium text-[#C5D0C4] mb-1">
                      Preferred Date
                    </label>
                    <input
                      id="inq-date"
                      type="date"
                      value={inqVisitDate}
                      onChange={(e) => setInqVisitDate(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#18221B] px-3 py-2.5 text-xs text-[#F5F3ED] focus:border-[#B99B65] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="inq-msg" className="block text-[11px] font-medium text-[#C5D0C4] mb-1">
                      Message *
                    </label>
                    <textarea
                      id="inq-msg"
                      rows={3}
                      value={inqMessage}
                      onChange={(e) => setInqMessage(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#18221B] px-3 py-2.5 text-xs text-[#F5F3ED] focus:border-[#B99B65] focus:outline-none"
                    />
                    {inqErrors.message && <p className="mt-1 text-[11px] text-red-400">{inqErrors.message}</p>}
                  </div>

                  <button
                    type="submit"
                    disabled={submittingInq}
                    className="w-full rounded-full bg-[#B99B65] py-3 text-xs font-semibold text-[#18221B] hover:bg-[#c8aa74] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submittingInq ? 'Submitting...' : 'Request Viewing'}
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>

        {/* Similar Properties */}
        {similarProperties.length > 0 && (
          <section className="mt-20 border-t border-white/10 pt-14">
            <h2 className="font-serif text-3xl font-medium text-[#F5F3ED]">
              Similar Listings in Dhaka
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {similarProperties.map((p) => (
                <PropertyCard key={p.id} property={p} variant="editorial" />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Fullscreen Image Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen property gallery"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#101812]/95 p-4 text-[#F5F3ED]"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close gallery lightbox"
            className="absolute right-5 top-5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="relative flex max-h-[80vh] max-w-5xl items-center justify-center">
            {photos.length > 1 && (
              <button
                type="button"
                onClick={() => setActivePhotoIndex((i) => (i - 1 + photos.length) % photos.length)}
                aria-label="Previous image"
                className="mr-3 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <img
              src={photos[safePhotoIndex]}
              alt={`${property.title} fullscreen ${safePhotoIndex + 1}`}
              referrerPolicy="no-referrer"
              className="max-h-[76vh] rounded-xl object-contain"
            />
            {photos.length > 1 && (
              <button
                type="button"
                onClick={() => setActivePhotoIndex((i) => (i + 1) % photos.length)}
                aria-label="Next image"
                className="ml-3 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
          <p className="mt-4 text-xs text-[#C5D0C4] tabular-nums">
            {safePhotoIndex + 1} / {photos.length} · {property.title}
          </p>
        </div>
      )}
    </div>
  );
};
