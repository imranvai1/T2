import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  FileText,
  ImagePlus,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  IMG_BANANI,
  IMG_BARIDHARA,
  IMG_COMMERCIAL,
  IMG_HERO,
  IMG_PENTHOUSE,
} from '../data/seedData';
import { submitAdvertisement, uploadMediaFile } from '../services/firestoreService';
import type { FurnishingStatus, ListingType, PropertyCategory } from '../types/realEstate';
import { formatBdtExact } from '../utils/formatters';
import {
  sanitizeSafeUrl,
  validateAdvertisementInput,
  validateSafeUploadFile,
} from '../utils/validation';

const CATEGORIES: PropertyCategory[] = [
  'Apartment',
  'Residential Flat',
  'Duplex',
  'Penthouse',
  'Luxury Residence',
  'Commercial Space',
  'Office',
  'Land',
  'Building',
];

const CURATED_SAMPLE_IMAGES = [
  { label: 'Gulshan Penthouse', url: IMG_PENTHOUSE },
  { label: 'Banani Terrace', url: IMG_BANANI },
  { label: 'Baridhara Duplex', url: IMG_BARIDHARA },
  { label: 'Commercial Tower', url: IMG_COMMERCIAL },
  { label: 'Contemporary Residence', url: IMG_HERO },
];

export const AdvertisePage: React.FC = () => {
  const {
    packages,
    siteContent,
    firebaseUser,
    userProfile,
    signIn,
    pushToast,
    navigate,
  } = useApp();

  const activePackages = packages.filter((p) => p.active);
  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    activePackages[1]?.id || activePackages[0]?.id || 'pkg-featured',
  );

  const [submitterName, setSubmitterName] = useState('');
  const [submitterPhone, setSubmitterPhone] = useState('');
  const [submitterEmail, setSubmitterEmail] = useState('');
  const [ownershipInfo, setOwnershipInfo] = useState('Direct Property Owner');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PropertyCategory>('Apartment');
  const [listingType, setListingType] = useState<ListingType>('Sale');
  const [location, setLocation] = useState('Gulshan');
  const [address, setAddress] = useState('');
  const [priceBdt, setPriceBdt] = useState('');
  const [bedrooms, setBedrooms] = useState('3');
  const [bathrooms, setBathrooms] = useState('3');
  const [sqft, setSqft] = useState('2400');
  const [furnishing, setFurnishing] = useState<FurnishingStatus>('Semi-Furnished');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([IMG_BANANI]);
  const [documents, setDocuments] = useState<string[]>([]);
  const [paymentReference, setPaymentReference] = useState('');
  const [uploading, setUploading] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setSubmitterName((prev) => prev || userProfile.displayName || '');
      setSubmitterEmail((prev) => prev || userProfile.email || '');
      setSubmitterPhone((prev) => prev || userProfile.phone || '');
    }
  }, [userProfile]);

  const selectedPackage =
    activePackages.find((p) => p.id === selectedPackageId) || activePackages[0];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'image' | 'doc') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!firebaseUser) {
      pushToast('Please sign in first to upload files securely.', 'info');
      e.target.value = '';
      return;
    }
    const fileCheck = validateSafeUploadFile(file, target);
    if (!fileCheck.valid) {
      pushToast(fileCheck.error || 'Invalid file selected.', 'error');
      e.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const url = sanitizeSafeUrl(await uploadMediaFile(file));
      if (!url) throw new Error('Invalid uploaded media URL.');
      if (target === 'image') {
        setImages((prev) => [...prev, url]);
      } else {
        setDocuments((prev) => [...prev, url]);
      }
      pushToast(`${target === 'image' ? 'Property photo' : 'Document'} uploaded.`, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      pushToast('Sign in with Google to submit your property for review.', 'info');
      await signIn();
      return;
    }
    if (!selectedPackage) {
      pushToast('No active advertising package is currently available.', 'error');
      return;
    }

    const parsedPrice = Number(priceBdt);
    const check = validateAdvertisementInput({
      submitterName,
      submitterPhone,
      submitterEmail,
      ownershipInfo,
      title,
      location,
      priceBdt: parsedPrice,
      description,
      packageId: selectedPackage.id,
    });

    if (!check.valid) {
      setErrors(check.errors);
      pushToast('Please review the highlighted fields before submitting.', 'error');
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const id = await submitAdvertisement({
        submitterUid: firebaseUser.uid,
        submitterName: submitterName.trim(),
        submitterPhone: submitterPhone.trim(),
        submitterEmail: submitterEmail.trim(),
        ownershipInfo: ownershipInfo.trim(),
        title: title.trim(),
        category,
        listingType,
        location,
        address: address.trim() || `${location}, Dhaka`,
        priceBdt: parsedPrice,
        bedrooms: Number(bedrooms) || 0,
        bathrooms: Number(bathrooms) || 1,
        sqft: Number(sqft) || 1500,
        furnishing,
        description: description.trim(),
        images: images.length > 0 ? images : [IMG_BANANI],
        documents,
        packageId: selectedPackage.id,
        packageName: selectedPackage.name,
        packagePriceBdt: selectedPackage.priceBdt,
        paymentReference: paymentReference.trim() || undefined,
        paymentStatus: paymentReference.trim() ? 'Pending Verification' : 'Unpaid',
      });
      setSubmittedId(id);
      pushToast('Property advertisement submitted for moderation review.', 'success');
    } catch {
      pushToast('Unable to submit listing. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F3ED] pb-24 text-[#18221B]">
      {/* Hero Banner */}
      <section className="bg-[#18221B] pt-[148px] sm:pt-[158px] lg:pt-[124px] pb-16 text-[#F5F3ED]">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#B99B65]">
              Post an Ad · Taqwa Realtor Ltd.
            </p>
            <h1 className="mt-3 font-serif text-4xl font-medium leading-tight sm:text-5xl">
              Reach Buyers &amp; Renters Across Dhaka
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#F5F3ED]/80 sm:text-base">
              Post your home, flat, office, or land plot. Our team reviews every ad before it goes
              live on the site.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 pt-12 sm:px-8">
        {/* Step 1: Select Advertising Package */}
        <section className="mb-14">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B99B65]">
              Step 1 · Choose an Ad Plan
            </p>
            <h2 className="mt-1 font-serif text-3xl font-medium">Ad Plans (BDT)</h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {activePackages.map((pkg) => {
              const selected = pkg.id === selectedPackage?.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPackageId(pkg.id)}
                  className={`flex flex-col justify-between rounded-xl border p-6 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-[#102B2B] bg-[#102B2B] text-[#F5F3ED] shadow-lg'
                      : 'border-[#102B2B]/15 bg-white text-[#102B2B] hover:border-[#B99B65]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#B99B65]">
                        {pkg.durationDays} Days
                      </span>
                      {pkg.premiumIncluded && (
                        <Sparkles className="h-4 w-4 text-[#B99B65]" aria-hidden="true" />
                      )}
                    </div>
                    <h3 className="mt-2 font-serif text-2xl font-medium">{pkg.name}</h3>
                    <p
                      className={`mt-1 text-xs ${
                        selected ? 'text-[#F5F3ED]/75' : 'text-[#87958D]'
                      }`}
                    >
                      {pkg.subtitle}
                    </p>

                    <p className="mt-5 font-serif text-3xl font-semibold tabular-nums">
                      {formatBdtExact(pkg.priceBdt)}
                    </p>

                    <ul className="mt-5 space-y-2 border-t border-current/12 pt-4 text-xs">
                      {pkg.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B99B65]" />
                          <span className={selected ? 'text-[#F5F3ED]/85' : 'text-[#14243D]/80'}>
                            {feat}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className={`mt-6 rounded-lg py-2.5 text-center text-xs font-semibold ${
                      selected
                        ? 'bg-[#B99B65] text-[#102B2B]'
                        : 'border border-[#102B2B]/20 text-[#102B2B]'
                    }`}
                  >
                    {selected ? 'Selected Tier' : 'Select Package'}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Property Submission Form */}
        {submittedId ? (
          <div className="mx-auto max-w-2xl rounded-xl border border-[#102B2B]/15 bg-white p-10 text-center shadow-sm">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#102B2B]" />
            <h2 className="mt-4 font-serif text-3xl font-medium">
              Advertisement Submitted for Moderation
            </h2>
            <p className="mt-2 text-sm text-[#14243D]/75">
              Submission Reference: <span className="font-mono font-semibold">{submittedId}</span>
            </p>
            <p className="mt-3 text-sm text-[#14243D]/75">
              Your listing is currently <span className="font-semibold text-[#102B2B]">Pending</span>{' '}
              review. Our Dhaka moderation team will verify ownership and publish it once approved.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/account?tab=submissions')}
                className="rounded-lg bg-[#102B2B] px-5 py-2.5 text-xs font-semibold text-[#F5F3ED]"
              >
                Track Status in My Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmittedId(null);
                  setTitle('');
                  setDescription('');
                }}
                className="rounded-lg border border-[#102B2B]/20 px-5 py-2.5 text-xs font-semibold text-[#102B2B]"
              >
                Submit Another Property
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-8 lg:grid-cols-12"
            noValidate
          >
            <div className="lg:col-span-8 space-y-6 rounded-xl border border-[#102B2B]/12 bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#102B2B]/10 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B99B65]">
                    Step 2 · Property & Owner Dossier
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-medium">Listing Submission Form</h2>
                </div>
                {!firebaseUser && (
                  <button
                    type="button"
                    onClick={signIn}
                    className="rounded-lg bg-[#14243D] px-4 py-2 text-xs font-semibold text-[#F5F3ED]"
                  >
                    Sign In with Google to Submit
                  </button>
                )}
              </div>

              {/* Submitter Information */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ad-name" className="block text-xs font-medium mb-1">
                    Owner / Representative Full Name *
                  </label>
                  <input
                    id="ad-name"
                    type="text"
                    value={submitterName}
                    onChange={(e) => setSubmitterName(e.target.value)}
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm focus:border-[#B99B65] focus:outline-none"
                  />
                  {errors.submitterName && (
                    <p className="mt-1 text-xs text-red-700">{errors.submitterName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="ad-phone" className="block text-xs font-medium mb-1">
                    Contact Phone (+880) *
                  </label>
                  <input
                    id="ad-phone"
                    type="tel"
                    value={submitterPhone}
                    onChange={(e) => setSubmitterPhone(e.target.value)}
                    placeholder="+880 1711-000000"
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm focus:border-[#B99B65] focus:outline-none"
                  />
                  {errors.submitterPhone && (
                    <p className="mt-1 text-xs text-red-700">{errors.submitterPhone}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="ad-email" className="block text-xs font-medium mb-1">
                    Email Address *
                  </label>
                  <input
                    id="ad-email"
                    type="email"
                    value={submitterEmail}
                    onChange={(e) => setSubmitterEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm focus:border-[#B99B65] focus:outline-none"
                  />
                  {errors.submitterEmail && (
                    <p className="mt-1 text-xs text-red-700">{errors.submitterEmail}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="ad-ownership" className="block text-xs font-medium mb-1">
                    Ownership / Authorization *
                  </label>
                  <select
                    id="ad-ownership"
                    value={ownershipInfo}
                    onChange={(e) => setOwnershipInfo(e.target.value)}
                    className="w-full rounded-lg border border-[#102B2B]/18 bg-white px-3 py-2.5 text-sm focus:border-[#B99B65] focus:outline-none"
                  >
                    <option value="Direct Property Owner">Direct Property Owner</option>
                    <option value="Authorized Family Representative">Authorized Family Representative</option>
                    <option value="Developer / Corporate Asset Team">Developer / Corporate Asset Team</option>
                    <option value="Power of Attorney Holder">Power of Attorney Holder</option>
                  </select>
                </div>
              </div>

              {/* Property Details */}
              <div className="grid grid-cols-1 gap-4 border-t border-[#102B2B]/10 pt-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="ad-title" className="block text-xs font-medium mb-1">
                    Property Title *
                  </label>
                  <input
                    id="ad-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Banani Road-12 South-Facing Luxury Apartment"
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm focus:border-[#B99B65] focus:outline-none"
                  />
                  {errors.title && <p className="mt-1 text-xs text-red-700">{errors.title}</p>}
                </div>

                <div>
                  <label htmlFor="ad-type" className="block text-xs font-medium mb-1">
                    Listing Type
                  </label>
                  <select
                    id="ad-type"
                    value={listingType}
                    onChange={(e) => setListingType(e.target.value as ListingType)}
                    className="w-full rounded-lg border border-[#102B2B]/18 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="Sale">For Sale</option>
                    <option value="Rent">For Rent</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ad-category" className="block text-xs font-medium mb-1">
                    Property Category
                  </label>
                  <select
                    id="ad-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as PropertyCategory)}
                    className="w-full rounded-lg border border-[#102B2B]/18 bg-white px-3 py-2.5 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ad-location" className="block text-xs font-medium mb-1">
                    Dhaka Location *
                  </label>
                  <select
                    id="ad-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-lg border border-[#102B2B]/18 bg-white px-3 py-2.5 text-sm"
                  >
                    {siteContent.configuredLocations.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ad-price" className="block text-xs font-medium mb-1">
                    Asking Price in BDT ({listingType === 'Rent' ? 'Monthly' : 'Total'}) *
                  </label>
                  <input
                    id="ad-price"
                    type="number"
                    min={1}
                    value={priceBdt}
                    onChange={(e) => setPriceBdt(e.target.value)}
                    placeholder={listingType === 'Rent' ? 'e.g. 150000' : 'e.g. 42000000'}
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm tabular-nums"
                  />
                  {errors.priceBdt && <p className="mt-1 text-xs text-red-700">{errors.priceBdt}</p>}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="ad-address" className="block text-xs font-medium mb-1">
                    Street / Road / Block Address
                  </label>
                  <input
                    id="ad-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / Plot, Road, Block, Dhaka"
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-4">
                  <div>
                    <label htmlFor="ad-beds" className="block text-xs font-medium mb-1">
                      Bedrooms
                    </label>
                    <input
                      id="ad-beds"
                      type="number"
                      min={0}
                      value={bedrooms}
                      onChange={(e) => setBedrooms(e.target.value)}
                      className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="ad-baths" className="block text-xs font-medium mb-1">
                      Bathrooms
                    </label>
                    <input
                      id="ad-baths"
                      type="number"
                      min={1}
                      value={bathrooms}
                      onChange={(e) => setBathrooms(e.target.value)}
                      className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="ad-sqft" className="block text-xs font-medium mb-1">
                      Size (sq ft)
                    </label>
                    <input
                      id="ad-sqft"
                      type="number"
                      min={100}
                      value={sqft}
                      onChange={(e) => setSqft(e.target.value)}
                      className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="ad-furnish" className="block text-xs font-medium mb-1">
                      Furnishing
                    </label>
                    <select
                      id="ad-furnish"
                      value={furnishing}
                      onChange={(e) => setFurnishing(e.target.value as FurnishingStatus)}
                      className="w-full rounded-lg border border-[#102B2B]/18 bg-white px-2.5 py-2 text-sm"
                    >
                      <option value="Furnished">Furnished</option>
                      <option value="Semi-Furnished">Semi-Furnished</option>
                      <option value="Unfurnished">Unfurnished</option>
                    </select>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="ad-desc" className="block text-xs font-medium mb-1">
                    Detailed Architectural & Property Description *
                  </label>
                  <textarea
                    id="ad-desc"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe floor orientation, natural light, parking bays, building security, and proximity to landmarks..."
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                  />
                  {errors.description && (
                    <p className="mt-1 text-xs text-red-700">{errors.description}</p>
                  )}
                </div>
              </div>

              {/* Photos & Documents Upload */}
              <div className="space-y-4 border-t border-[#102B2B]/10 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#14243D]">
                      Property Photography & Verification Documents
                    </p>
                    <p className="text-xs text-[#87958D]">
                      Upload JPG/PNG/WebP photos (max 6 MB) or attach curated architectural preview images.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#102B2B]/20 bg-[#F5F3ED] px-3 py-2 text-xs font-semibold hover:border-[#B99B65]">
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleFileUpload(e, 'image')}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#102B2B]/20 bg-white px-3 py-2 text-xs font-semibold hover:border-[#B99B65]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Deed / Floor Plan (PDF)</span>
                      <input
                        type="file"
                        accept="application/pdf,image/jpeg,image/png"
                        onChange={(e) => handleFileUpload(e, 'doc')}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Image thumbnails */}
                <div className="flex flex-wrap gap-3">
                  {images.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="relative h-20 w-28 overflow-hidden rounded-lg border border-[#102B2B]/15">
                      <img src={url} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                      {images.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute right-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-white"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#87958D]">
                  <span>Sample architectural photos:</span>
                  {CURATED_SAMPLE_IMAGES.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() =>
                        setImages((prev) =>
                          prev.includes(sample.url) ? prev : [...prev, sample.url],
                        )
                      }
                      className="rounded border border-[#102B2B]/15 px-2 py-1 text-[#102B2B] hover:border-[#B99B65]"
                    >
                      + {sample.label}
                    </button>
                  ))}
                </div>

                {documents.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {documents.map((docUrl, i) => (
                      <span
                        key={docUrl}
                        className="inline-flex items-center gap-1.5 rounded bg-[#F5F3ED] px-2.5 py-1 text-xs"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#B99B65]" />
                        <span>Document #{i + 1}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Summary & Payment Verification Sidebar */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="sticky top-24 rounded-xl border border-[#102B2B]/15 bg-white p-6 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B99B65]">
                  Campaign Summary
                </p>
                <h3 className="mt-1 font-serif text-2xl font-medium">
                  {selectedPackage?.name}
                </h3>
                <p className="mt-1 text-xs text-[#87958D]">
                  Active for {selectedPackage?.durationDays} days upon approval
                </p>

                <div className="mt-5 flex items-baseline justify-between border-y border-[#102B2B]/10 py-4">
                  <span className="text-sm font-medium">Package Fee</span>
                  <span className="font-serif text-2xl font-semibold tabular-nums">
                    {formatBdtExact(selectedPackage?.priceBdt || 0)}
                  </span>
                </div>

                <div className="mt-5">
                  <label htmlFor="ad-payref" className="block text-xs font-medium mb-1">
                    Manual Payment Reference (Optional)
                  </label>
                  <input
                    id="ad-payref"
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="bKash / Bank Txn ID or 'Pay on Approval'"
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                  />
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#87958D]">
                    Listings never publish automatically. Our moderation team reviews ownership and
                    confirms package activation.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#102B2B] py-3.5 text-xs font-semibold text-[#F5F3ED] hover:bg-[#14243D] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4 text-[#B99B65]" />
                  <span>
                    {submitting
                      ? 'Submitting For Review...'
                      : firebaseUser
                      ? 'Submit Property Advertisement'
                      : 'Sign In & Submit Listing'}
                  </span>
                </button>
              </div>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
};
