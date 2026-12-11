import React, { useEffect, useState } from 'react';
import {
  Bell,
  Building2,
  CheckCircle2,
  FileCheck2,
  Heart,
  LogOut,
  MessageSquare,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PropertyCard } from '../components/PropertyCard';
import {
  fetchUserAdvertisements,
  fetchUserInquiries,
  markNotificationRead,
  resubmitCorrectedAdvertisement,
  updateUserProfile,
} from '../services/firestoreService';
import type { AdvertisementSubmission, PropertyInquiry } from '../types/realEstate';
import { formatBdtPrice, formatDhakaDate } from '../utils/formatters';
import { sanitizeText } from '../utils/validation';

type AccountTab = 'profile' | 'wishlist' | 'submissions' | 'inquiries' | 'notifications';

export const AccountPage: React.FC = () => {
  const {
    currentPath,
    authReady,
    firebaseUser,
    userProfile,
    isStaff,
    signIn,
    signOutUser,
    refreshProfile,
    properties,
    wishlistIds,
    notifications,
    refreshNotifications,
    pushToast,
    navigate,
  } = useApp();

  const [tab, setTab] = useState<AccountTab>('profile');
  const [submissions, setSubmissions] = useState<AdvertisementSubmission[]>([]);
  const [inquiries, setInquiries] = useState<PropertyInquiry[]>([]);
  const [loadingLists, setLoadingLists] = useState(false);

  // Profile editor state
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [bio, setBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Correction resubmission state
  const [editingAd, setEditingAd] = useState<AdvertisementSubmission | null>(null);
  const [corrTitle, setCorrTitle] = useState('');
  const [corrPrice, setCorrPrice] = useState('');
  const [corrDesc, setCorrDesc] = useState('');
  const [resubmitting, setResubmitting] = useState(false);

  useEffect(() => {
    const qIdx = currentPath.indexOf('?');
    if (qIdx !== -1) {
      const t = new URLSearchParams(currentPath.slice(qIdx + 1)).get('tab') as AccountTab | null;
      if (t && ['profile', 'wishlist', 'submissions', 'inquiries', 'notifications'].includes(t)) {
        setTab(t);
      }
    }
  }, [currentPath]);

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setPhone(userProfile.phone || '');
      setCompanyName(userProfile.companyName || '');
      setBio(userProfile.bio || '');
    }
  }, [userProfile]);

  const loadAccountActivity = async () => {
    if (!firebaseUser) return;
    setLoadingLists(true);
    try {
      const [ads, inqs] = await Promise.all([
        fetchUserAdvertisements(firebaseUser.uid),
        fetchUserInquiries(firebaseUser.uid),
      ]);
      setSubmissions(ads);
      setInquiries(inqs);
    } catch {
      // ignore if user has no entries yet
    } finally {
      setLoadingLists(false);
    }
  };

  useEffect(() => {
    if (firebaseUser) {
      loadAccountActivity();
    }
  }, [firebaseUser]);

  const savedProperties = properties.filter((p) => wishlistIds.includes(p.id));
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSavingProfile(true);
    try {
      await updateUserProfile(firebaseUser.uid, {
        displayName: displayName.trim() || 'Member',
        phone: phone.trim(),
        companyName: companyName.trim(),
        bio: bio.trim(),
      });
      await refreshProfile();
      pushToast('Account profile updated.', 'success');
    } catch {
      pushToast('Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAd) return;
    const cleanTitle = sanitizeText(corrTitle, 180);
    const cleanDesc = sanitizeText(corrDesc, 5000);
    const numericPrice = Number(corrPrice);
    if (cleanTitle.length < 4) {
      pushToast('Property title must be at least 4 characters.', 'error');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      pushToast('Enter a valid price in BDT.', 'error');
      return;
    }
    if (cleanDesc.length < 15) {
      pushToast('Description must be at least 15 characters.', 'error');
      return;
    }
    setResubmitting(true);
    try {
      await resubmitCorrectedAdvertisement(editingAd.id, {
        title: cleanTitle,
        priceBdt: numericPrice,
        description: cleanDesc,
      });
      setEditingAd(null);
      await loadAccountActivity();
      pushToast('Updated listing resubmitted for moderation review.', 'success');
    } catch {
      pushToast('Could not resubmit listing.', 'error');
    } finally {
      setResubmitting(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      await refreshNotifications();
    } catch {
      pushToast('Could not mark notification as read.', 'error');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F3ED] pt-[142px] sm:pt-[152px] lg:pt-[116px] pb-20 text-center text-sm text-[#102B2B]">
        Loading your account...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-[#F5F3ED] pt-[142px] sm:pt-[152px] lg:pt-[116px] pb-20 text-[#102B2B]">
        <div className="mx-auto max-w-5xl px-4 sm:px-8 space-y-10">
          <div className="rounded-xl border border-[#102B2B]/15 bg-white p-10 text-center shadow-xs">
            <UserIcon className="mx-auto h-10 w-10 text-[#B99B65]" />
            <h1 className="mt-4 font-serif text-3xl font-medium">
              Sign In to Taqwa Realtor Client Portal
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-sm text-[#14243D]/75">
              Sync your saved property wishlist across devices, track your Advertise With Us
              submissions, and review advisor responses.
            </p>
            <button
              type="button"
              onClick={signIn}
              className="mt-6 rounded-lg bg-[#102B2B] px-6 py-3 text-xs font-semibold text-[#F5F3ED] hover:bg-[#14243D] cursor-pointer"
            >
              Sign In with Google
            </button>
          </div>

          {savedProperties.length > 0 && (
            <div>
              <h2 className="font-serif text-2xl font-medium">
                Guest Wishlist ({savedProperties.length})
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3">
                {savedProperties.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F3ED] pt-[142px] sm:pt-[152px] lg:pt-[116px] pb-20 text-[#102B2B]">
      <div className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-8">
        {/* Account Header */}
        <div className="flex flex-col justify-between gap-6 rounded-xl bg-[#102B2B] p-7 text-[#F5F3ED] sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded bg-[#B99B65] px-2.5 py-0.5 text-[11px] font-semibold text-[#102B2B]">
                {userProfile?.role || 'Customer'}
              </span>
              <span className="text-xs text-[#F5F3ED]/70">{firebaseUser.email}</span>
            </div>
            <h1 className="mt-2 font-serif text-3xl font-medium">
              Welcome, {userProfile?.displayName || firebaseUser.displayName || 'Member'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isStaff && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#B99B65] px-4 py-2.5 text-xs font-semibold text-[#102B2B]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Open Admin Console</span>
              </button>
            )}
            <button
              type="button"
              onClick={signOutUser}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-4 py-2.5 text-xs font-medium text-[#F5F3ED] hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-[#102B2B]/12 pb-3">
          {[
            { id: 'profile' as const, label: 'Profile', icon: UserIcon },
            { id: 'wishlist' as const, label: `Saved Wishlist (${savedProperties.length})`, icon: Heart },
            {
              id: 'submissions' as const,
              label: `My Advertisements (${submissions.length})`,
              icon: FileCheck2,
            },
            {
              id: 'inquiries' as const,
              label: `Inquiry History (${inquiries.length})`,
              icon: MessageSquare,
            },
            {
              id: 'notifications' as const,
              label: `Notifications${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
              icon: Bell,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#102B2B] text-[#F5F3ED]'
                    : 'bg-white text-[#102B2B] border border-[#102B2B]/12 hover:border-[#B99B65]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[#B99B65]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Panels */}
        <div className="mt-8">
          {tab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="max-w-2xl space-y-4 rounded-xl border border-[#102B2B]/12 bg-white p-7"
            >
              <h2 className="font-serif text-2xl font-medium">Personal Details</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-name" className="block text-xs font-medium mb-1">
                    Full Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prof-phone" className="block text-xs font-medium mb-1">
                    Bangladesh Phone (+880)
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+880 1711-000000"
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="prof-company" className="block text-xs font-medium mb-1">
                  Company / Organization (Optional)
                </label>
                <input
                  id="prof-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-bio" className="block text-xs font-medium mb-1">
                  Investment / Property Preferences
                </label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-[#102B2B] px-5 py-2.5 text-xs font-semibold text-[#F5F3ED] hover:bg-[#14243D]"
              >
                {savingProfile ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </form>
          )}

          {tab === 'wishlist' && (
            <div>
              {savedProperties.length === 0 ? (
                <div className="rounded-xl border border-[#102B2B]/12 bg-white p-12 text-center">
                  <Heart className="mx-auto h-8 w-8 text-[#B99B65]" />
                  <h2 className="mt-3 font-serif text-2xl font-medium">No Saved Properties Yet</h2>
                  <p className="mt-1 text-sm text-[#14243D]/70">
                    Tap the heart icon on any residence to build your private Dhaka shortlist.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/properties')}
                    className="mt-5 rounded-lg bg-[#102B2B] px-5 py-2.5 text-xs font-semibold text-[#F5F3ED]"
                  >
                    Browse Properties
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                  {savedProperties.map((p) => (
                    <PropertyCard key={p.id} property={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'submissions' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-medium">Submitted Property Advertisements</h2>
                <button
                  type="button"
                  onClick={() => navigate('/advertise')}
                  className="rounded-lg bg-[#B99B65] px-4 py-2 text-xs font-semibold text-[#102B2B]"
                >
                  + Submit New Listing
                </button>
              </div>

              {editingAd && (
                <form
                  onSubmit={handleResubmit}
                  className="rounded-xl border border-[#B99B65] bg-white p-6 space-y-4"
                >
                  <h3 className="font-serif text-xl font-medium">
                    Resubmit Corrected Listing: {editingAd.title}
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <input
                      type="text"
                      value={corrTitle}
                      onChange={(e) => setCorrTitle(e.target.value)}
                      placeholder="Updated title"
                      className="rounded-lg border border-[#102B2B]/20 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      value={corrPrice}
                      onChange={(e) => setCorrPrice(e.target.value)}
                      placeholder="Price (BDT)"
                      className="rounded-lg border border-[#102B2B]/20 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={corrDesc}
                    onChange={(e) => setCorrDesc(e.target.value)}
                    className="w-full rounded-lg border border-[#102B2B]/20 px-3 py-2 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={resubmitting}
                      className="rounded-lg bg-[#102B2B] px-4 py-2 text-xs font-semibold text-[#F5F3ED]"
                    >
                      {resubmitting ? 'Resubmitting...' : 'Resubmit For Approval'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingAd(null)}
                      className="rounded-lg border border-[#102B2B]/20 px-4 py-2 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {loadingLists ? (
                <p className="text-sm text-[#87958D]">Loading submissions...</p>
              ) : submissions.length === 0 ? (
                <div className="rounded-xl border border-[#102B2B]/12 bg-white p-10 text-center">
                  <Building2 className="mx-auto h-8 w-8 text-[#B99B65]" />
                  <p className="mt-3 text-sm text-[#14243D]/75">
                    You have not submitted any property advertisements yet.
                  </p>
                </div>
              ) : (
                submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-[#102B2B]/12 bg-white p-6 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded px-2.5 py-0.5 text-[11px] font-semibold ${
                            sub.status === 'Approved'
                              ? 'bg-[#102B2B] text-[#F5F3ED]'
                              : sub.status === 'Rejected'
                              ? 'bg-[#7f1d1d] text-white'
                              : 'bg-[#B99B65] text-[#102B2B]'
                          }`}
                        >
                          {sub.status}
                        </span>
                        <span className="text-xs text-[#87958D]">
                          {sub.packageName} · Payment: {sub.paymentStatus}
                        </span>
                      </div>
                      <h3 className="font-serif text-xl font-medium">{sub.title}</h3>
                      <p className="text-xs text-[#14243D]/75">
                        {sub.location} · {formatBdtPrice(sub.priceBdt, sub.listingType)} · Submitted{' '}
                        {formatDhakaDate(sub.createdAt)}
                      </p>
                      {(sub.rejectionReason || sub.adminNotes) && (
                        <p className="mt-2 rounded bg-[#F5F3ED] p-2.5 text-xs text-[#102B2B]">
                          <strong>Moderator Note:</strong> {sub.rejectionReason || sub.adminNotes}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 gap-2">
                      {sub.status === 'Corrections Requested' && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAd(sub);
                            setCorrTitle(sub.title);
                            setCorrPrice(String(sub.priceBdt));
                            setCorrDesc(sub.description);
                          }}
                          className="rounded-lg bg-[#102B2B] px-4 py-2 text-xs font-semibold text-[#F5F3ED]"
                        >
                          Edit & Resubmit
                        </button>
                      )}
                      {sub.status === 'Approved' && sub.publishedPropertyId && (
                        <button
                          type="button"
                          onClick={() => navigate(`/properties/${sub.publishedPropertyId}`)}
                          className="rounded-lg border border-[#102B2B]/20 px-4 py-2 text-xs font-semibold"
                        >
                          View Published Listing
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'inquiries' && (
            <div className="space-y-4">
              <h2 className="font-serif text-2xl font-medium">My Viewing & Consultation Inquiries</h2>
              {inquiries.length === 0 ? (
                <div className="rounded-xl border border-[#102B2B]/12 bg-white p-10 text-center text-sm text-[#87958D]">
                  No property inquiries submitted under this account yet.
                </div>
              ) : (
                inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="rounded-xl border border-[#102B2B]/12 bg-white p-5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-serif text-lg font-medium">
                        {inq.propertyTitle || `${inq.inquiryType} Request`}
                      </span>
                      <span className="rounded bg-[#F5F3ED] px-2.5 py-1 text-xs font-semibold text-[#102B2B]">
                        Lead Status: {inq.leadStatus}
                      </span>
                    </div>
                    <p className="text-sm text-[#14243D]/80">{inq.message}</p>
                    <p className="text-xs text-[#87958D]">
                      Submitted {formatDhakaDate(inq.createdAt)}
                      {inq.preferredVisitDate ? ` · Requested Visit: ${inq.preferredVisitDate}` : ''}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-3">
              <h2 className="font-serif text-2xl font-medium">Notifications</h2>
              {notifications.length === 0 ? (
                <div className="rounded-xl border border-[#102B2B]/12 bg-white p-10 text-center text-sm text-[#87958D]">
                  You are completely caught up.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`flex items-start justify-between gap-4 rounded-xl border p-5 ${
                      n.read
                        ? 'border-[#102B2B]/10 bg-white/70'
                        : 'border-[#B99B65] bg-white shadow-xs'
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-sm text-[#102B2B]">{n.title}</p>
                      <p className="mt-1 text-xs text-[#14243D]/75">{n.message}</p>
                      <p className="mt-1.5 text-[11px] text-[#87958D]">
                        {formatDhakaDate(n.createdAt)}
                      </p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#102B2B]/15 px-3 py-1.5 text-xs font-medium hover:border-[#B99B65]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#B99B65]" />
                        <span>Mark Read</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
