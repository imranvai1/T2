import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  Copy,
  Database,
  FileCheck2,
  FileText,
  Layers,
  MessageSquare,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TaqwaLogo } from '../components/TaqwaLogo';
import {
  deleteProperty,
  fetchAllAdvertisements,
  fetchAllInquiriesForStaff,
  fetchAllPropertiesForStaff,
  fetchAuditLogs,
  fetchStaffMembers,
  moderateAdvertisement,
  saveAdvertisingPackage,
  saveProperty,
  saveSiteContent,
  saveStaffMember,
  seedInitialCatalogToFirestore,
  updateInquiryLead,
  uploadMediaFile,
} from '../services/firestoreService';
import { IMG_BANANI, IMG_BARIDHARA, IMG_COMMERCIAL, IMG_HERO, IMG_PENTHOUSE } from '../data/seedData';
import type {
  AdvertisementSubmission,
  AdvertisingPackage,
  AuditLog,
  FurnishingStatus,
  LeadStatus,
  ListingType,
  Model3DPreset,
  Property,
  PropertyCategory,
  PropertyInquiry,
  PropertyStatus,
  SiteContentData,
  StaffMember,
  StaffRole,
} from '../types/realEstate';
import { formatBdtExact, formatBdtPrice, formatDhakaDate, generateSlug } from '../utils/formatters';
import { computeDashboardMetrics } from '../utils/propertyFilters';
import {
  isValidEmail,
  isValidFirestoreId,
  sanitizeSafeUrl,
  validateSafeUploadFile,
} from '../utils/validation';

type AdminTab =
  | 'overview'
  | 'properties'
  | 'moderation'
  | 'packages'
  | 'inquiries'
  | 'cms'
  | 'staff'
  | 'audit';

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

const BLANK_PROPERTY = (): Omit<Property, 'createdAt' | 'updatedAt'> => ({
  id: '',
  slug: '',
  title: '',
  description: '',
  category: 'Apartment',
  listingType: 'Sale',
  priceBdt: 35_000_000,
  location: 'Gulshan',
  neighborhood: '',
  division: 'Dhaka',
  district: 'Dhaka',
  address: '',
  bedrooms: 3,
  bathrooms: 3,
  sqft: 2400,
  floorNumber: '5th Floor',
  totalFloors: 10,
  parking: 1,
  furnishing: 'Semi-Furnished',
  amenities: ['24/7 Security', 'Backup Generator', 'Lift'],
  coverImage: IMG_PENTHOUSE,
  galleryImages: [IMG_PENTHOUSE, IMG_HERO],
  model3dPreset: 'penthouse',
  status: 'Available',
  isPremium: false,
  isFeatured: false,
  isVerified: true,
  isSampleDemo: false,
  viewsCount: 0,
});

export const AdminDashboardPage: React.FC = () => {
  const {
    authReady,
    firebaseUser,
    userProfile,
    isStaff,
    isSuperAdmin,
    signIn,
    navigate,
    properties: publicProperties,
    catalogFromDb,
    refreshCatalog,
    packages,
    siteContent,
    refreshSiteData,
    pushToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [adminProperties, setAdminProperties] = useState<Property[]>([]);
  const [submissions, setSubmissions] = useState<AdvertisementSubmission[]>([]);
  const [inquiries, setInquiries] = useState<PropertyInquiry[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Property Editor Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProp, setEditingProp] = useState<Omit<Property, 'createdAt' | 'updatedAt'>>(
    BLANK_PROPERTY(),
  );
  const [amenitiesText, setAmenitiesText] = useState('24/7 Security, Backup Generator, Lift');
  const [savingProp, setSavingProp] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Moderation notes map
  const [modNoteById, setModNoteById] = useState<Record<string, string>>({});
  const [modFeaturedById, setModFeaturedById] = useState<Record<string, boolean>>({});
  const [modPremiumById, setModPremiumById] = useState<Record<string, boolean>>({});

  // CMS Draft
  const [cmsDraft, setCmsDraft] = useState<SiteContentData>(siteContent);
  const [savingCms, setSavingCms] = useState(false);

  // Package Edit Draft
  const [pkgDrafts, setPkgDrafts] = useState<AdvertisingPackage[]>(packages);

  // New Staff Draft
  const [staffUid, setStaffUid] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('Property Manager');

  useEffect(() => {
    setCmsDraft(siteContent);
  }, [siteContent]);

  useEffect(() => {
    setPkgDrafts(packages);
  }, [packages]);

  const actor = {
    uid: firebaseUser?.uid || '',
    email: firebaseUser?.email || '',
    role: userProfile?.role || (isSuperAdmin ? 'Super Admin' : 'Staff'),
  };

  const loadAdminData = useCallback(async () => {
    if (!firebaseUser || !isStaff) return;
    setLoadingAdmin(true);
    try {
      const role = userProfile?.role;
      const isAgentOnly = role === 'Agent' && !isSuperAdmin;
      const [propsRes, adsRes, inqRes, staffRes, logsRes] = await Promise.all([
        fetchAllPropertiesForStaff().catch(() => []),
        fetchAllAdvertisements().catch(() => []),
        fetchAllInquiriesForStaff(isAgentOnly ? firebaseUser.uid : undefined).catch(() => []),
        fetchStaffMembers().catch(() => []),
        fetchAuditLogs().catch(() => []),
      ]);
      setAdminProperties(propsRes.length > 0 ? propsRes : publicProperties);
      setSubmissions(adsRes);
      setInquiries(inqRes);
      setStaffList(staffRes);
      setAuditLogs(logsRes);
    } finally {
      setLoadingAdmin(false);
    }
  }, [firebaseUser, isStaff, isSuperAdmin, userProfile?.role, publicProperties]);

  useEffect(() => {
    if (authReady && isStaff) {
      loadAdminData();
    }
  }, [authReady, isStaff, loadAdminData]);

  // Strict RBAC guard screen
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#102B2B] flex items-center justify-center text-[#F5F3ED] text-sm">
        Verifying administrative credentials...
      </div>
    );
  }

  if (!firebaseUser || !isStaff) {
    return (
      <div className="min-h-screen bg-[#102B2B] flex items-center justify-center p-6 text-[#F5F3ED]">
        <div className="max-w-md w-full rounded-xl border border-[#B99B65]/30 bg-[#14243D] p-8 text-center shadow-2xl">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#B99B65]" />
          <h1 className="mt-4 font-serif text-3xl font-medium">
            Taqwa Realtor Administrative Console
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#F5F3ED]/75">
            Access is restricted to authorized Super Admins, Property Managers, Content Managers,
            and Taqwa Advisors.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            {!firebaseUser ? (
              <button
                type="button"
                onClick={signIn}
                className="w-full rounded-lg bg-[#B99B65] py-3 text-xs font-semibold text-[#102B2B] cursor-pointer"
              >
                Sign In with Google
              </button>
            ) : (
              <p className="rounded bg-white/10 p-3 text-xs text-[#F5F3ED]/85">
                Signed in as {firebaseUser.email} (Role: {userProfile?.role || 'Customer'}). Staff
                permissions required.
              </p>
            )}
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 py-2.5 text-xs font-medium text-[#F5F3ED]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Storefront</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const metrics = computeDashboardMetrics(adminProperties, submissions, inquiries);

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      await seedInitialCatalogToFirestore(actor);
      await Promise.all([refreshCatalog(), refreshSiteData(), loadAdminData()]);
      pushToast('Sample Dhaka catalog, packages, and CMS seeded to Firestore.', 'success');
    } catch {
      pushToast('Unable to seed database. Check permissions.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const openCreateModal = () => {
    const fresh = BLANK_PROPERTY();
    setEditingProp(fresh);
    setAmenitiesText(fresh.amenities.join(', '));
    setEditorOpen(true);
  };

  const openEditModal = (prop: Property) => {
    setEditingProp({ ...prop });
    setAmenitiesText((prop.amenities || []).join(', '));
    setEditorOpen(true);
  };

  const handleDuplicateProperty = async (prop: Property) => {
    try {
      const copyId = `prop-${Date.now()}`;
      await saveProperty(
        {
          ...prop,
          id: copyId,
          title: `${prop.title} (Copy)`,
          slug: `${prop.slug}-copy-${copyId.slice(-4)}`,
          status: 'Draft',
          isSampleDemo: false,
          viewsCount: 0,
        },
        actor,
      );
      await Promise.all([refreshCatalog(), loadAdminData()]);
      pushToast('Property duplicated as Draft.', 'success');
    } catch {
      pushToast('Unable to duplicate property.', 'error');
    }
  };

  const handleDeleteProperty = async (prop: Property) => {
    try {
      await deleteProperty(prop.id, prop.title, actor);
      await Promise.all([refreshCatalog(), loadAdminData()]);
      pushToast(`Deleted "${prop.title}".`, 'info');
    } catch {
      pushToast('Unable to delete property. Check permissions.', 'error');
    }
  };

  const handleSaveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProp.title.trim().length < 3) {
      pushToast('Property title must be at least 3 characters.', 'error');
      return;
    }
    if (editingProp.description.trim().length < 10) {
      pushToast('Property description must be at least 10 characters.', 'error');
      return;
    }
    if (!Number.isFinite(editingProp.priceBdt) || editingProp.priceBdt < 0) {
      pushToast('Enter a valid price in BDT.', 'error');
      return;
    }
    setSavingProp(true);
    try {
      const finalSlug = editingProp.slug.trim() || generateSlug(editingProp.title);
      await saveProperty(
        {
          ...editingProp,
          id: editingProp.id || `prop-${Date.now()}`,
          slug: finalSlug,
          address: editingProp.address.trim() || `${editingProp.location}, Dhaka`,
          amenities: amenitiesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          isSampleDemo: false,
        },
        actor,
      );
      setEditorOpen(false);
      await Promise.all([refreshCatalog(), loadAdminData()]);
      pushToast('Property listing saved to Firestore.', 'success');
    } catch {
      pushToast('Failed to save property.', 'error');
    } finally {
      setSavingProp(false);
    }
  };

  const handleAdminImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fileCheck = validateSafeUploadFile(file, 'image');
    if (!fileCheck.valid) {
      pushToast(fileCheck.error || 'Only JPG, PNG, and WebP images are permitted.', 'error');
      e.target.value = '';
      return;
    }
    setUploadingImg(true);
    try {
      const url = sanitizeSafeUrl(await uploadMediaFile(file));
      if (!url) throw new Error('Invalid image URL returned.');
      setEditingProp((prev) => ({
        ...prev,
        coverImage: prev.coverImage || url,
        galleryImages: [...(prev.galleryImages || []), url],
      }));
      pushToast('Uploaded image added to listing gallery.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const handleModerate = async (
    ad: AdvertisementSubmission,
    decision: 'Approved' | 'Rejected' | 'Corrections Requested',
  ) => {
    try {
      const note = modNoteById[ad.id] || '';
      await moderateAdvertisement(
        ad,
        decision,
        {
          adminNotes: note,
          rejectionReason: decision !== 'Approved' ? note || `Marked as ${decision}` : undefined,
          paymentStatus: decision === 'Approved' ? 'Paid' : ad.paymentStatus,
          isFeatured: modFeaturedById[ad.id] ?? ad.packageId !== 'pkg-basic',
          isPremium: modPremiumById[ad.id] ?? (ad.packageId === 'pkg-premium' || ad.packageId === 'pkg-corporate'),
        },
        actor,
      );
      await Promise.all([refreshCatalog(), loadAdminData()]);
      pushToast(`Submission "${ad.title}" marked ${decision}.`, 'success');
    } catch {
      pushToast('Moderation action failed.', 'error');
    }
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCms(true);
    try {
      await saveSiteContent(cmsDraft, actor);
      await refreshSiteData();
      pushToast('Website CMS configuration saved.', 'success');
    } catch {
      pushToast('Failed to save CMS updates.', 'error');
    } finally {
      setSavingCms(false);
    }
  };

  const handleSavePackage = async (pkg: AdvertisingPackage) => {
    try {
      await saveAdvertisingPackage(pkg, actor);
      await refreshSiteData();
      pushToast(`Package "${pkg.name}" updated.`, 'success');
    } catch {
      pushToast('Failed to update package.', 'error');
    }
  };

  const handleUpdateInquiry = async (
    inqId: string,
    patch: { leadStatus?: LeadStatus; assignedAgentUid?: string; internalNotes?: string },
  ) => {
    try {
      await updateInquiryLead(inqId, patch, actor);
      await loadAdminData();
      pushToast('Inquiry lead updated.', 'success');
    } catch {
      pushToast('Failed to update inquiry.', 'error');
    }
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidFirestoreId(staffUid.trim())) {
      pushToast('Enter a valid Firebase User UID (alphanumeric, dashes, underscores).', 'error');
      return;
    }
    if (!isValidEmail(staffEmail)) {
      pushToast('Enter a valid staff email address.', 'error');
      return;
    }
    try {
      await saveStaffMember(
        {
          uid: staffUid.trim(),
          email: staffEmail.trim(),
          displayName: staffName.trim() || staffEmail.split('@')[0],
          role: staffRole,
          active: true,
        },
        actor,
      );
      setStaffUid('');
      setStaffEmail('');
      setStaffName('');
      await loadAdminData();
      pushToast('Staff role saved.', 'success');
    } catch {
      pushToast('Failed to assign staff role.', 'error');
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview & Analytics', icon: BarChart3 },
    { id: 'properties', label: 'Properties Catalog', icon: Building2 },
    { id: 'moderation', label: `Moderation (${metrics.pendingSubmissions})`, icon: FileCheck2 },
    { id: 'packages', label: 'Ad Packages', icon: Layers },
    { id: 'inquiries', label: `Inquiries CRM (${metrics.newInquiries})`, icon: MessageSquare },
    { id: 'cms', label: 'Content CMS', icon: FileText },
    ...(isSuperAdmin ? [{ id: 'staff' as const, label: 'Staff & RBAC', icon: Users }] : []),
    { id: 'audit', label: 'Audit Logs', icon: ClipboardList },
  ];

  const maxViews = Math.max(1, ...metrics.locationViews.map((l) => l.views));

  return (
    <div className="min-h-screen bg-[#F5F3ED] text-[#102B2B] flex flex-col lg:flex-row">
      {/* Dedicated SaaS Left Sidebar */}
      <aside className="w-full lg:w-68 shrink-0 bg-[#102B2B] text-[#F5F3ED] flex flex-col justify-between p-5">
        <div>
          <div className="border-b border-white/10 pb-5">
            <TaqwaLogo variant="light" />
            <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-[#B99B65]">
              Admin Workspace · {actor.role}
            </p>
          </div>

          <nav className="mt-6 flex flex-wrap lg:flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#B99B65] text-[#102B2B] font-semibold'
                      : 'text-[#F5F3ED]/80 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 border-t border-white/10 pt-4 space-y-2.5">
          {!catalogFromDb && (
            <button
              type="button"
              onClick={handleSeedDatabase}
              disabled={seeding}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#14243D] border border-[#B99B65]/40 px-3 py-2.5 text-xs font-semibold text-[#B99B65] hover:bg-[#1a2f50]"
            >
              <Database className="h-3.5 w-3.5" />
              <span>{seeding ? 'Seeding...' : 'Seed Sample Catalog'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2.5 text-xs font-medium text-[#F5F3ED] hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Public Website</span>
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 overflow-x-hidden">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#102B2B]/12 pb-5">
          <div>
            <h1 className="font-serif text-3xl font-medium">
              {navItems.find((n) => n.id === tab)?.label || 'Dashboard'}
            </h1>
            <p className="text-xs text-[#87958D]">
              Signed in as {actor.email} · {loadingAdmin ? 'Syncing Firestore...' : 'Live Connected'}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {!catalogFromDb && (
              <button
                type="button"
                onClick={handleSeedDatabase}
                disabled={seeding}
                className="rounded-lg border border-[#102B2B]/20 bg-white px-4 py-2 text-xs font-semibold text-[#102B2B] hover:border-[#B99B65]"
              >
                {seeding ? 'Seeding Firestore...' : 'Seed Sample Catalog to DB'}
              </button>
            )}
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#102B2B] px-4 py-2 text-xs font-semibold text-[#F5F3ED] hover:bg-[#14243D]"
            >
              <Plus className="h-4 w-4 text-[#B99B65]" />
              <span>Add Property</span>
            </button>
          </div>
        </div>

        {/* 1. OVERVIEW & ANALYTICS */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {[
                { label: 'Total Listings', val: metrics.totalProperties, sub: `${metrics.availableProperties} Available` },
                { label: 'Pending Moderation', val: metrics.pendingSubmissions, sub: 'User Submissions' },
                { label: 'Client Inquiries', val: metrics.totalInquiries, sub: `${metrics.newInquiries} New Leads` },
                { label: 'Total Property Views', val: metrics.totalViews, sub: `${metrics.soldProperties} Sold · ${metrics.rentedProperties} Rented` },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-xl border border-[#102B2B]/12 bg-white p-5"
                >
                  <p className="text-xs font-medium text-[#87958D]">{kpi.label}</p>
                  <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">{kpi.val}</p>
                  <p className="mt-1 text-xs text-[#B99B65] font-medium">{kpi.sub}</p>
                </div>
              ))}
            </div>

            {/* Clean Data Visualization Charts */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-[#102B2B]/12 bg-white p-6">
                <h2 className="font-serif text-xl font-medium">Views & Inventory by Dhaka District</h2>
                <div className="mt-5 space-y-3">
                  {metrics.locationViews.slice(0, 7).map((loc) => (
                    <div key={loc.location} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{loc.location}</span>
                        <span className="tabular-nums text-[#87958D]">
                          {loc.views} views · {loc.listings} listings
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F5F3ED]">
                        <div
                          className="h-full rounded-full bg-[#102B2B]"
                          style={{ width: `${Math.max(8, (loc.views / maxViews) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#102B2B]/12 bg-white p-6">
                <h2 className="font-serif text-xl font-medium">Portfolio Category Distribution</h2>
                <div className="mt-5 space-y-3">
                  {metrics.categoryBreakdown.map((item) => (
                    <div
                      key={item.category}
                      className="flex items-center justify-between border-b border-[#102B2B]/8 pb-2.5 text-sm"
                    >
                      <span>{item.category}</span>
                      <span className="font-mono text-xs font-semibold rounded bg-[#F5F3ED] px-2.5 py-1 tabular-nums">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. PROPERTIES CRUD */}
        {tab === 'properties' && (
          <div className="rounded-xl border border-[#102B2B]/12 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#102B2B] text-[#F5F3ED]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Property</th>
                    <th className="px-4 py-3 font-semibold">Location</th>
                    <th className="px-4 py-3 font-semibold">Price (BDT)</th>
                    <th className="px-4 py-3 font-semibold">Status & Flags</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#102B2B]/10">
                  {adminProperties.map((prop) => (
                    <tr key={prop.id} className="hover:bg-[#F5F3ED]/50">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={sanitizeSafeUrl(prop.coverImage, IMG_HERO)}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-11 w-14 rounded object-cover bg-[#102B2B]"
                          />
                          <div>
                            <p className="font-semibold text-[#102B2B]">{prop.title}</p>
                            <p className="text-[11px] text-[#87958D]">
                              {prop.category} · {prop.listingType}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">{prop.location}</td>
                      <td className="px-4 py-3.5 font-semibold tabular-nums">
                        {formatBdtPrice(prop.priceBdt, prop.listingType)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="rounded bg-[#102B2B] px-2 py-0.5 text-[10px] font-semibold text-[#F5F3ED]">
                            {prop.status}
                          </span>
                          {prop.isPremium && (
                            <span className="rounded bg-[#B99B65] px-2 py-0.5 text-[10px] font-semibold text-[#102B2B]">
                              Premium
                            </span>
                          )}
                          {prop.isFeatured && (
                            <span className="rounded border border-[#102B2B]/20 px-2 py-0.5 text-[10px]">
                              Featured
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(prop)}
                            className="rounded border border-[#102B2B]/20 px-2.5 py-1 font-medium hover:border-[#B99B65]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateProperty(prop)}
                            aria-label={`Duplicate ${prop.title}`}
                            className="rounded border border-[#102B2B]/20 p-1 hover:border-[#B99B65]"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProperty(prop)}
                            aria-label={`Delete ${prop.title}`}
                            className="rounded border border-red-200 p-1 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. SUBMISSION MODERATION CENTER */}
        {tab === 'moderation' && (
          <div className="space-y-4">
            {submissions.length === 0 ? (
              <div className="rounded-xl border border-[#102B2B]/12 bg-white p-12 text-center text-sm text-[#87958D]">
                No property advertisements in the moderation queue yet.
              </div>
            ) : (
              submissions.map((ad) => (
                <div
                  key={ad.id}
                  className="rounded-xl border border-[#102B2B]/12 bg-white p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded px-2.5 py-0.5 text-[11px] font-semibold ${
                            ad.status === 'Approved'
                              ? 'bg-[#102B2B] text-[#F5F3ED]'
                              : ad.status === 'Rejected'
                              ? 'bg-[#7f1d1d] text-white'
                              : 'bg-[#B99B65] text-[#102B2B]'
                          }`}
                        >
                          {ad.status}
                        </span>
                        <span className="text-xs font-medium text-[#87958D]">
                          {ad.packageName} ({formatBdtExact(ad.packagePriceBdt)}) · Payment:{' '}
                          {ad.paymentStatus}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-serif text-2xl font-medium">{ad.title}</h3>
                      <p className="text-xs text-[#14243D]/75">
                        {ad.category} · {ad.listingType} · {ad.location} ·{' '}
                        {formatBdtPrice(ad.priceBdt, ad.listingType)}
                      </p>
                      <p className="mt-1 text-xs text-[#87958D]">
                        Submitted by {ad.submitterName} ({ad.submitterPhone}, {ad.submitterEmail}) ·{' '}
                        {ad.ownershipInfo}
                      </p>
                    </div>
                    <p className="text-xs text-[#87958D]">{formatDhakaDate(ad.createdAt)}</p>
                  </div>

                  <p className="text-sm text-[#14243D]/80">{ad.description}</p>

                  {ad.images.length > 0 && (
                    <div className="flex gap-2.5 overflow-x-auto">
                      {ad.images.map((img, i) => (
                        <img
                          key={`${img}-${i}`}
                          src={sanitizeSafeUrl(img, IMG_HERO)}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-16 w-24 rounded object-cover border border-[#102B2B]/15"
                        />
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 border-t border-[#102B2B]/10 pt-4 md:grid-cols-12 md:items-center">
                    <div className="md:col-span-5">
                      <input
                        type="text"
                        value={modNoteById[ad.id] || ''}
                        onChange={(e) =>
                          setModNoteById((prev) => ({ ...prev, [ad.id]: e.target.value }))
                        }
                        placeholder="Moderator notes / correction instructions..."
                        className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="md:col-span-3 flex items-center gap-4 text-xs">
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={modFeaturedById[ad.id] ?? ad.packageId !== 'pkg-basic'}
                          onChange={(e) =>
                            setModFeaturedById((p) => ({ ...p, [ad.id]: e.target.checked }))
                          }
                        />
                        <span>Featured</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={
                            modPremiumById[ad.id] ??
                            (ad.packageId === 'pkg-premium' || ad.packageId === 'pkg-corporate')
                          }
                          onChange={(e) =>
                            setModPremiumById((p) => ({ ...p, [ad.id]: e.target.checked }))
                          }
                        />
                        <span>Premium</span>
                      </label>
                    </div>
                    <div className="md:col-span-4 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleModerate(ad, 'Approved')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#102B2B] px-3.5 py-2 text-xs font-semibold text-[#F5F3ED] hover:bg-[#14243D]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#B99B65]" />
                        <span>Approve & Publish</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleModerate(ad, 'Corrections Requested')}
                        className="rounded-lg border border-[#B99B65] px-3 py-2 text-xs font-semibold text-[#102B2B]"
                      >
                        Request Edits
                      </button>
                      <button
                        type="button"
                        onClick={() => handleModerate(ad, 'Rejected')}
                        className="rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-700"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 4. ADVERTISING PACKAGES */}
        {tab === 'packages' && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {pkgDrafts.map((pkg, idx) => (
              <div
                key={pkg.id}
                className="rounded-xl border border-[#102B2B]/12 bg-white p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <input
                    type="text"
                    value={pkg.name}
                    onChange={(e) =>
                      setPkgDrafts((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, name: e.target.value } : p)),
                      )
                    }
                    className="font-serif text-xl font-semibold border-b border-[#102B2B]/15 pb-1 focus:outline-none"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={pkg.active}
                      onChange={(e) =>
                        setPkgDrafts((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, active: e.target.checked } : p)),
                        )
                      }
                    />
                    <span>Active</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#87958D] mb-1">Price (BDT)</label>
                    <input
                      type="number"
                      value={pkg.priceBdt}
                      onChange={(e) =>
                        setPkgDrafts((prev) =>
                          prev.map((p, i) =>
                            i === idx ? { ...p, priceBdt: Number(e.target.value) } : p,
                          ),
                        )
                      }
                      className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#87958D] mb-1">Duration (Days)</label>
                    <input
                      type="number"
                      value={pkg.durationDays}
                      onChange={(e) =>
                        setPkgDrafts((prev) =>
                          prev.map((p, i) =>
                            i === idx ? { ...p, durationDays: Number(e.target.value) } : p,
                          ),
                        )
                      }
                      className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleSavePackage(pkg)}
                  className="rounded-lg bg-[#102B2B] px-4 py-2 text-xs font-semibold text-[#F5F3ED]"
                >
                  Save Package Configuration
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 5. INQUIRIES CRM */}
        {tab === 'inquiries' && (
          <div className="space-y-4">
            {inquiries.length === 0 ? (
              <div className="rounded-xl border border-[#102B2B]/12 bg-white p-12 text-center text-sm text-[#87958D]">
                No customer inquiries recorded yet.
              </div>
            ) : (
              inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="rounded-xl border border-[#102B2B]/12 bg-white p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm">
                        {inq.name} · {inq.phone} · {inq.email}
                      </p>
                      <p className="text-xs text-[#B99B65] font-medium">
                        {inq.propertyTitle || `${inq.inquiryType} Request`}
                      </p>
                    </div>
                    <span className="text-xs text-[#87958D]">{formatDhakaDate(inq.createdAt)}</span>
                  </div>

                  <p className="text-sm text-[#14243D]/80">{inq.message}</p>

                  <div className="flex flex-wrap items-center gap-3 border-t border-[#102B2B]/10 pt-3">
                    <select
                      value={inq.leadStatus}
                      onChange={(e) =>
                        handleUpdateInquiry(inq.id, { leadStatus: e.target.value as LeadStatus })
                      }
                      aria-label={`Lead status for ${inq.name}`}
                      className="rounded-lg border border-[#102B2B]/20 bg-white px-3 py-1.5 text-xs font-medium"
                    >
                      {(
                        [
                          'New',
                          'Contacted',
                          'Site Visit Scheduled',
                          'Negotiating',
                          'Closed',
                          'Archived',
                        ] as const
                      ).map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    {staffList.length > 0 && (
                      <select
                        value={inq.assignedAgentUid || ''}
                        onChange={(e) =>
                          handleUpdateInquiry(inq.id, { assignedAgentUid: e.target.value })
                        }
                        aria-label={`Assign agent for ${inq.name}`}
                        className="rounded-lg border border-[#102B2B]/20 bg-white px-3 py-1.5 text-xs"
                      >
                        <option value="">Unassigned Advisor</option>
                        {staffList.map((s) => (
                          <option key={s.uid} value={s.uid}>
                            {s.displayName} ({s.role})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 6. CONTENT MANAGEMENT (CMS) */}
        {tab === 'cms' && (
          <form
            onSubmit={handleSaveCms}
            className="max-w-3xl space-y-5 rounded-xl border border-[#102B2B]/12 bg-white p-7"
          >
            <h2 className="font-serif text-2xl font-medium">Website Content & Brand Settings</h2>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Hero Headline</label>
                <input
                  type="text"
                  value={cmsDraft.heroHeadline}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, heroHeadline: e.target.value })}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Hero Supporting Copy</label>
                <textarea
                  rows={2}
                  value={cmsDraft.heroSubheadline}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, heroSubheadline: e.target.value })}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Final CTA Headline</label>
                <input
                  type="text"
                  value={cmsDraft.ctaHeadline}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, ctaHeadline: e.target.value })}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium mb-1">Company Phone</label>
                <input
                  type="text"
                  value={cmsDraft.phone}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, phone: e.target.value })}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">WhatsApp Number</label>
                <input
                  type="text"
                  value={cmsDraft.whatsapp}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, whatsapp: e.target.value })}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Contact Email</label>
                <input
                  type="email"
                  value={cmsDraft.email}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, email: e.target.value })}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Area Measurement Unit</label>
                <select
                  value={cmsDraft.measurementUnit}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      measurementUnit: e.target.value as 'sqft' | 'katha',
                    })
                  }
                  className="w-full rounded-lg border border-[#102B2B]/18 bg-white px-3 py-2 text-sm"
                >
                  <option value="sqft">Square Feet (sq ft)</option>
                  <option value="katha">Katha (Bangladesh Land Unit)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Dhaka Office Address</label>
              <input
                type="text"
                value={cmsDraft.officeAddress}
                onChange={(e) => setCmsDraft({ ...cmsDraft, officeAddress: e.target.value })}
                className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingCms}
              className="rounded-lg bg-[#102B2B] px-5 py-2.5 text-xs font-semibold text-[#F5F3ED]"
            >
              {savingCms ? 'Saving CMS...' : 'Publish Content Changes'}
            </button>
          </form>
        )}

        {/* 7. STAFF RBAC (SUPER ADMIN ONLY) */}
        {tab === 'staff' && isSuperAdmin && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveStaff}
              className="lg:col-span-5 space-y-4 rounded-xl border border-[#102B2B]/12 bg-white p-6"
            >
              <h2 className="font-serif text-2xl font-medium">Assign Staff RBAC Role</h2>
              <div>
                <label className="block text-xs font-medium mb-1">Firebase User UID *</label>
                <input
                  type="text"
                  value={staffUid}
                  onChange={(e) => setStaffUid(e.target.value)}
                  placeholder="User Firebase Auth UID"
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Staff Email *</label>
                <input
                  type="email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Display Name</label>
                <input
                  type="text"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Role</label>
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as StaffRole)}
                  className="w-full rounded-lg border border-[#102B2B]/18 bg-white px-3 py-2 text-sm"
                >
                  <option value="Super Admin">Super Admin</option>
                  <option value="Property Manager">Property Manager</option>
                  <option value="Content Manager">Content Manager</option>
                  <option value="Agent">Agent</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#102B2B] py-2.5 text-xs font-semibold text-[#F5F3ED]"
              >
                Save Staff Role
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-serif text-2xl font-medium">Active Staff Directory</h2>
              {staffList.length === 0 ? (
                <p className="rounded-xl border border-[#102B2B]/12 bg-white p-6 text-xs text-[#87958D]">
                  No additional staff roles assigned yet. Bootstrapped Super Admin active.
                </p>
              ) : (
                staffList.map((s) => (
                  <div
                    key={s.uid}
                    className="flex items-center justify-between rounded-xl border border-[#102B2B]/12 bg-white p-4 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-sm">{s.displayName}</p>
                      <p className="text-[#87958D]">{s.email}</p>
                    </div>
                    <span className="rounded bg-[#102B2B] px-2.5 py-1 font-semibold text-[#F5F3ED]">
                      {s.role}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 8. AUDIT LOGS */}
        {tab === 'audit' && (
          <div className="rounded-xl border border-[#102B2B]/12 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#102B2B] text-[#F5F3ED]">
                  <tr>
                    <th className="px-4 py-3">Timestamp (Dhaka)</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#102B2B]/10">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-[#87958D]">
                        No administrative audit actions logged yet.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-4 py-3 whitespace-nowrap">{formatDhakaDate(log.createdAt)}</td>
                        <td className="px-4 py-3">
                          {log.actorEmail} ({log.actorRole})
                        </td>
                        <td className="px-4 py-3 font-semibold">{log.action}</td>
                        <td className="px-4 py-3 text-[#14243D]/80">{log.details}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Property Create/Edit Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Property editor"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102B2B]/70 p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSaveProperty}
            className="my-8 w-full max-w-3xl rounded-xl bg-white p-6 sm:p-8 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#102B2B]/10 pb-3">
              <h2 className="font-serif text-2xl font-medium">
                {editingProp.id ? 'Edit Property Listing' : 'Create Property Listing'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 hover:bg-[#F5F3ED]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Property Title *</label>
                <input
                  type="text"
                  required
                  value={editingProp.title}
                  onChange={(e) =>
                    setEditingProp({
                      ...editingProp,
                      title: e.target.value,
                      slug: editingProp.id ? editingProp.slug : generateSlug(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Category</label>
                <select
                  value={editingProp.category}
                  onChange={(e) =>
                    setEditingProp({ ...editingProp, category: e.target.value as PropertyCategory })
                  }
                  className="w-full rounded-lg border border-[#102B2B]/18 bg-white px-3 py-2 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Listing Type</label>
                <select
                  value={editingProp.listingType}
                  onChange={(e) =>
                    setEditingProp({ ...editingProp, listingType: e.target.value as ListingType })
                  }
                  className="w-full rounded-lg border border-[#102B2B]/18 bg-white px-3 py-2 text-sm"
                >
                  <option value="Sale">Sale</option>
                  <option value="Rent">Rent</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Price (BDT)</label>
                <input
                  type="number"
                  value={editingProp.priceBdt}
                  onChange={(e) =>
                    setEditingProp({ ...editingProp, priceBdt: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Dhaka Location</label>
                <select
                  value={editingProp.location}
                  onChange={(e) => setEditingProp({ ...editingProp, location: e.target.value })}
                  className="w-full rounded-lg border border-[#102B2B]/18 bg-white px-3 py-2 text-sm"
                >
                  {siteContent.configuredLocations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Street Address</label>
                <input
                  type="text"
                  value={editingProp.address}
                  onChange={(e) => setEditingProp({ ...editingProp, address: e.target.value })}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                <div>
                  <label className="block text-xs font-medium mb-1">Bedrooms</label>
                  <input
                    type="number"
                    value={editingProp.bedrooms}
                    onChange={(e) =>
                      setEditingProp({ ...editingProp, bedrooms: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Bathrooms</label>
                  <input
                    type="number"
                    value={editingProp.bathrooms}
                    onChange={(e) =>
                      setEditingProp({ ...editingProp, bathrooms: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Area (sq ft)</label>
                  <input
                    type="number"
                    value={editingProp.sqft}
                    onChange={(e) =>
                      setEditingProp({ ...editingProp, sqft: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Status</label>
                <select
                  value={editingProp.status}
                  onChange={(e) =>
                    setEditingProp({ ...editingProp, status: e.target.value as PropertyStatus })
                  }
                  className="w-full rounded-lg border border-[#102B2B]/18 bg-white px-3 py-2 text-sm"
                >
                  {(['Available', 'Sold', 'Rented', 'Pending Approval', 'Draft', 'Archived'] as const).map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Furnishing &amp; Layout Style</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={editingProp.furnishing}
                    onChange={(e) =>
                      setEditingProp({
                        ...editingProp,
                        furnishing: e.target.value as FurnishingStatus,
                      })
                    }
                    className="rounded-lg border border-[#102B2B]/18 bg-white px-2 py-2 text-xs"
                  >
                    <option value="Furnished">Furnished</option>
                    <option value="Semi-Furnished">Semi-Furnished</option>
                    <option value="Unfurnished">Unfurnished</option>
                  </select>
                  <select
                    value={editingProp.model3dPreset || 'penthouse'}
                    onChange={(e) =>
                      setEditingProp({
                        ...editingProp,
                        model3dPreset: e.target.value as Model3DPreset,
                      })
                    }
                    className="rounded-lg border border-[#102B2B]/18 bg-white px-2 py-2 text-xs"
                  >
                    <option value="penthouse">Penthouse Layout</option>
                    <option value="villa">Terrace Villa Layout</option>
                    <option value="duplex">Duplex Layout</option>
                    <option value="tower">Commercial Tower</option>
                    <option value="none">Land / Open Plot</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editingProp.description}
                  onChange={(e) => setEditingProp({ ...editingProp, description: e.target.value })}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">
                  Amenities (comma-separated)
                </label>
                <input
                  type="text"
                  value={amenitiesText}
                  onChange={(e) => setAmenitiesText(e.target.value)}
                  className="w-full rounded-lg border border-[#102B2B]/18 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium">Cover & Gallery Photography</label>
                  <label className="cursor-pointer rounded border border-[#102B2B]/20 px-2.5 py-1 text-xs font-medium">
                    {uploadingImg ? 'Uploading...' : '+ Upload Photo'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAdminImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[IMG_PENTHOUSE, IMG_BANANI, IMG_BARIDHARA, IMG_COMMERCIAL, IMG_HERO].map(
                    (sampleUrl) => (
                      <button
                        key={sampleUrl}
                        type="button"
                        onClick={() =>
                          setEditingProp((prev) => ({
                            ...prev,
                            coverImage: sampleUrl,
                            galleryImages: prev.galleryImages.includes(sampleUrl)
                              ? prev.galleryImages
                              : [sampleUrl, ...prev.galleryImages],
                          }))
                        }
                        className={`h-12 w-16 overflow-hidden rounded border-2 ${
                          editingProp.coverImage === sampleUrl
                            ? 'border-[#B99B65]'
                            : 'border-transparent opacity-70'
                        }`}
                      >
                        <img src={sampleUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-5 pt-2 text-xs">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingProp.isFeatured}
                    onChange={(e) =>
                      setEditingProp({ ...editingProp, isFeatured: e.target.checked })
                    }
                  />
                  <span>Featured on Homepage</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingProp.isPremium}
                    onChange={(e) =>
                      setEditingProp({ ...editingProp, isPremium: e.target.checked })
                    }
                  />
                  <span>Premium Collection</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingProp.isVerified}
                    onChange={(e) =>
                      setEditingProp({ ...editingProp, isVerified: e.target.checked })
                    }
                  />
                  <span>Verified Badge</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-[#102B2B]/10 pt-4">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg border border-[#102B2B]/20 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProp}
                className="rounded-lg bg-[#102B2B] px-5 py-2 text-xs font-semibold text-[#F5F3ED]"
              >
                {savingProp ? 'Saving...' : 'Save Property'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
