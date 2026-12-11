import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAP_SUPER_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  DEFAULT_ADVERTISING_PACKAGES,
  DEFAULT_SITE_CONTENT,
  INITIAL_SAMPLE_PROPERTIES,
} from '../data/seedData';
import type {
  AdvertisementSubmission,
  AdvertisingPackage,
  AuditLog,
  LeadStatus,
  NotificationItem,
  Property,
  PropertyInquiry,
  SiteContentData,
  StaffMember,
  StaffRole,
  UserProfile,
} from '../types/realEstate';
import {
  isValidFirestoreId,
  MAX_UPLOAD_SIZE_BYTES,
  sanitizeSafeUrl,
  sanitizeText,
} from '../utils/validation';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// --- User Profile & RBAC ---

export async function syncUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  try {
    const userRef = doc(db, 'users', params.uid);
    const snap = await getDoc(userRef);
    const isBootstrap = params.email.toLowerCase() === BOOTSTRAP_SUPER_ADMIN_EMAIL.toLowerCase();

    if (!snap.exists()) {
      const safePhoto = sanitizeSafeUrl(params.photoUrl);
      const profile: Record<string, unknown> = {
        uid: params.uid,
        email: sanitizeText(params.email, 160),
        displayName: sanitizeText(params.displayName || params.email.split('@')[0] || 'Member', 120) || 'Member',
        role: isBootstrap ? 'Super Admin' : 'Customer',
        wishlist: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safePhoto) profile.photoUrl = safePhoto;
      await setDoc(userRef, profile);
      return {
        uid: params.uid,
        email: params.email,
        displayName: String(profile.displayName),
        role: isBootstrap ? 'Super Admin' : 'Customer',
        photoUrl: params.photoUrl,
        wishlist: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    const data = snap.data();
    let effectiveRole = (data.role as UserProfile['role']) || 'Customer';

    // Check staff table for elevated RBAC role
    try {
      const staffSnap = await getDoc(doc(db, 'staff', params.uid));
      if (staffSnap.exists() && staffSnap.data().active === true) {
        effectiveRole = staffSnap.data().role as UserProfile['role'];
      } else if (isBootstrap) {
        effectiveRole = 'Super Admin';
      }
    } catch {
      if (isBootstrap) effectiveRole = 'Super Admin';
    }

    return {
      uid: data.uid,
      email: data.email,
      displayName: data.displayName,
      phone: data.phone,
      role: effectiveRole,
      companyName: data.companyName,
      bio: data.bio,
      photoUrl: data.photoUrl,
      wishlist: Array.isArray(data.wishlist) ? data.wishlist : [],
      createdAt: tsToIso(data.createdAt),
      updatedAt: tsToIso(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'companyName' | 'bio' | 'wishlist'>>,
): Promise<void> {
  if (!isValidFirestoreId(uid)) throw new Error('Invalid user ID.');
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) {
      payload.displayName = sanitizeText(updates.displayName, 120) || 'Member';
    }
    if (updates.phone !== undefined) payload.phone = sanitizeText(updates.phone, 32);
    if (updates.companyName !== undefined) payload.companyName = sanitizeText(updates.companyName, 120);
    if (updates.bio !== undefined) payload.bio = sanitizeText(updates.bio, 600);
    if (updates.wishlist !== undefined) {
      payload.wishlist = updates.wishlist
        .filter((id): id is string => isValidFirestoreId(id))
        .slice(0, 50);
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Public Catalog Reads (with deterministic fallback if DB hasn't been seeded yet) ---

export async function fetchPublicProperties(): Promise<{
  items: Property[];
  fromDatabase: boolean;
}> {
  const path = 'properties';
  try {
    const q = query(
      collection(db, 'properties'),
      where('status', 'in', ['Available', 'Sold', 'Rented']),
      limit(100),
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return { items: INITIAL_SAMPLE_PROPERTIES, fromDatabase: false };
    }
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Property),
        id: d.id,
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
      };
    });
    return { items, fromDatabase: true };
  } catch (error) {
    console.warn('Falling back to initial sample catalog:', error);
    return { items: INITIAL_SAMPLE_PROPERTIES, fromDatabase: false };
  }
}

export async function fetchAllPropertiesForStaff(): Promise<Property[]> {
  const path = 'properties';
  try {
    const q = query(collection(db, 'properties'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Property),
        id: d.id,
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdvertisingPackages(): Promise<AdvertisingPackage[]> {
  try {
    const q = query(collection(db, 'advertisingPackages'), orderBy('sortOrder', 'asc'), limit(20));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_ADVERTISING_PACKAGES;
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as AdvertisingPackage),
        id: d.id,
        updatedAt: tsToIso(data.updatedAt),
      };
    });
  } catch {
    return DEFAULT_ADVERTISING_PACKAGES;
  }
}

export async function fetchSiteContent(): Promise<SiteContentData> {
  try {
    const snap = await getDoc(doc(db, 'siteContent', 'main'));
    if (!snap.exists()) return DEFAULT_SITE_CONTENT;
    const payload = snap.data().payload as Partial<SiteContentData>;
    return { ...DEFAULT_SITE_CONTENT, ...payload };
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

// --- Property Mutations (Admin / Property Manager / Assigned Agent) ---

export async function saveProperty(
  property: Omit<Property, 'createdAt' | 'updatedAt'> & { createdAt?: string },
  actor?: { uid: string; email: string; role: string },
): Promise<void> {
  const id = isValidFirestoreId(property.id) ? property.id : makeId('prop');
  const path = `properties/${id}`;
  try {
    const ref = doc(db, 'properties', id);
    const existingSnap = await getDoc(ref);
    const safeCover = sanitizeSafeUrl(
      property.coverImage,
      '/src/assets/images/prop_gulshan_penthouse_1796953133792.jpg',
    );
    const safeGallery = (property.galleryImages || [])
      .map((u) => sanitizeSafeUrl(u))
      .filter(Boolean)
      .slice(0, 20);
    const payload: Record<string, unknown> = {
      ...property,
      id,
      slug:
        property.slug
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 160) || `property-${id.slice(-6)}`,
      title: sanitizeText(property.title, 180),
      description: sanitizeText(property.description, 5000),
      location: sanitizeText(property.location, 80),
      address: sanitizeText(property.address || `${property.location}, Dhaka`, 240),
      amenities: (property.amenities || []).map((a) => sanitizeText(a, 100)).filter(Boolean).slice(0, 30),
      coverImage: safeCover,
      galleryImages: safeGallery.length > 0 ? safeGallery : [safeCover],
      floorPlanUrl: property.floorPlanUrl ? sanitizeSafeUrl(property.floorPlanUrl) || undefined : undefined,
      videoTourUrl: property.videoTourUrl ? sanitizeSafeUrl(property.videoTourUrl) || undefined : undefined,
      virtualTour360Url: property.virtualTour360Url ? sanitizeSafeUrl(property.virtualTour360Url) || undefined : undefined,
      model3dUrl: property.model3dUrl ? sanitizeSafeUrl(property.model3dUrl) || undefined : undefined,
      nearbyFacilities: (property.nearbyFacilities || []).slice(0, 15),
      viewsCount: Math.max(0, Number(property.viewsCount) || 0),
      updatedAt: serverTimestamp(),
      createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
    };
    // Remove undefined keys so Firestore rules strict keys check passes
    Object.keys(payload).forEach((k) => {
      if (payload[k] === undefined) delete payload[k];
    });
    await setDoc(ref, payload);
    if (actor) {
      await recordAuditLog({
        ...actor,
        action: existingSnap.exists() ? 'Updated property listing' : 'Created property listing',
        targetType: 'property',
        targetId: id,
        details: `${sanitizeText(property.title, 180)} (${property.status})`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProperty(
  propertyId: string,
  title: string,
  actor: { uid: string; email: string; role: string },
): Promise<void> {
  const path = `properties/${propertyId}`;
  try {
    await deleteDoc(doc(db, 'properties', propertyId));
    await recordAuditLog({
      ...actor,
      action: 'Deleted property listing',
      targetType: 'property',
      targetId: propertyId,
      details: title,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedInitialCatalogToFirestore(actor: {
  uid: string;
  email: string;
  role: string;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const prop of INITIAL_SAMPLE_PROPERTIES) {
      const ref = doc(db, 'properties', prop.id);
      const data: Record<string, unknown> = {
        ...prop,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      Object.keys(data).forEach((k) => {
        if (data[k] === undefined) delete data[k];
      });
      batch.set(ref, data);
    }
    for (const pkg of DEFAULT_ADVERTISING_PACKAGES) {
      const ref = doc(db, 'advertisingPackages', pkg.id);
      batch.set(ref, { ...pkg, updatedAt: serverTimestamp() });
    }
    batch.set(doc(db, 'siteContent', 'main'), {
      id: 'main',
      payload: DEFAULT_SITE_CONTENT,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await recordAuditLog({
      ...actor,
      action: 'Seeded initial sample catalog & CMS defaults',
      targetType: 'system',
      targetId: 'seed-initial',
      details: `${INITIAL_SAMPLE_PROPERTIES.length} sample listings & ${DEFAULT_ADVERTISING_PACKAGES.length} packages`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'properties');
  }
}

// --- Advertise With Us Submissions & Moderation ---

export async function submitAdvertisement(
  submission: Omit<
    AdvertisementSubmission,
    'id' | 'status' | 'createdAt' | 'updatedAt'
  >,
): Promise<string> {
  const id = makeId('ad');
  const path = `advertisements/${id}`;
  try {
    const safeImages = (submission.images || [])
      .map((u) => sanitizeSafeUrl(u))
      .filter(Boolean)
      .slice(0, 15);
    const safeDocs = (submission.documents || [])
      .map((u) => sanitizeSafeUrl(u))
      .filter(Boolean)
      .slice(0, 10);
    const safePaymentStatus =
      submission.paymentStatus === 'Pending Verification' ? 'Pending Verification' : 'Unpaid';

    const payload: Record<string, unknown> = {
      id,
      submitterUid: submission.submitterUid,
      submitterName: sanitizeText(submission.submitterName, 120),
      submitterPhone: sanitizeText(submission.submitterPhone, 32),
      submitterEmail: sanitizeText(submission.submitterEmail, 160),
      ownershipInfo: sanitizeText(submission.ownershipInfo, 300),
      title: sanitizeText(submission.title, 180),
      category: sanitizeText(submission.category, 60),
      listingType: submission.listingType,
      location: sanitizeText(submission.location, 80),
      address: submission.address ? sanitizeText(submission.address, 240) : undefined,
      priceBdt: Math.max(0, Number(submission.priceBdt) || 0),
      bedrooms: submission.bedrooms,
      bathrooms: submission.bathrooms,
      sqft: submission.sqft,
      furnishing: submission.furnishing,
      description: sanitizeText(submission.description, 5000),
      images: safeImages,
      documents: safeDocs,
      packageId: sanitizeText(submission.packageId, 80),
      packageName: sanitizeText(submission.packageName, 100),
      packagePriceBdt: Math.max(0, Number(submission.packagePriceBdt) || 0),
      paymentReference: submission.paymentReference
        ? sanitizeText(submission.paymentReference, 120)
        : undefined,
      paymentStatus: safePaymentStatus,
      status: 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    Object.keys(payload).forEach((k) => {
      if (payload[k] === undefined) delete payload[k];
    });
    await setDoc(doc(db, 'advertisements', id), payload);

    // Notify admins
    const notifId = makeId('notif');
    await setDoc(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientUid: 'ADMIN',
      title: 'New Property Advertisement Submitted',
      message: `${sanitizeText(submission.submitterName, 60)} submitted "${sanitizeText(submission.title, 120)}" (${sanitizeText(submission.packageName, 60)}).`,
      type: 'submission',
      read: false,
      link: '/admin?tab=moderation',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserAdvertisements(uid: string): Promise<AdvertisementSubmission[]> {
  const path = 'advertisements';
  try {
    const q = query(
      collection(db, 'advertisements'),
      where('submitterUid', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        ...(d.data() as AdvertisementSubmission),
        id: d.id,
        createdAt: tsToIso(d.data().createdAt),
        updatedAt: tsToIso(d.data().updatedAt),
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllAdvertisements(): Promise<AdvertisementSubmission[]> {
  const path = 'advertisements';
  try {
    const q = query(collection(db, 'advertisements'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as AdvertisementSubmission),
      id: d.id,
      createdAt: tsToIso(d.data().createdAt),
      updatedAt: tsToIso(d.data().updatedAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function resubmitCorrectedAdvertisement(
  adId: string,
  updates: Partial<AdvertisementSubmission>,
): Promise<void> {
  if (!isValidFirestoreId(adId)) throw new Error('Invalid advertisement ID.');
  const path = `advertisements/${adId}`;
  try {
    const payload: Record<string, unknown> = {
      status: 'Pending',
      updatedAt: serverTimestamp(),
    };
    if (updates.title !== undefined) payload.title = sanitizeText(updates.title, 180);
    if (updates.priceBdt !== undefined) payload.priceBdt = Math.max(0, Number(updates.priceBdt) || 0);
    if (updates.description !== undefined) payload.description = sanitizeText(updates.description, 5000);
    if (updates.address !== undefined) payload.address = sanitizeText(updates.address, 240);
    if (updates.paymentReference !== undefined) {
      payload.paymentReference = sanitizeText(updates.paymentReference, 120);
    }
    await updateDoc(doc(db, 'advertisements', adId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function moderateAdvertisement(
  ad: AdvertisementSubmission,
  decision: 'Approved' | 'Rejected' | 'Corrections Requested',
  options: {
    adminNotes?: string;
    rejectionReason?: string;
    paymentStatus?: AdvertisementSubmission['paymentStatus'];
    isFeatured?: boolean;
    isPremium?: boolean;
  },
  actor: { uid: string; email: string; role: string },
): Promise<string | null> {
  const path = `advertisements/${ad.id}`;
  try {
    let publishedPropertyId: string | null = ad.publishedPropertyId || null;

    if (decision === 'Approved') {
      const propId = publishedPropertyId || makeId('prop');
      publishedPropertyId = propId;
      const slugBase = ad.title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .slice(0, 120);
      const uniqueSlug = `${slugBase || 'listing'}-${propId.slice(-5)}`.toLowerCase();

      const newProperty: Record<string, unknown> = {
        id: propId,
        slug: uniqueSlug,
        title: ad.title.slice(0, 180),
        description: ad.description.slice(0, 5000),
        category: ad.category,
        listingType: ad.listingType,
        priceBdt: ad.priceBdt,
        location: ad.location,
        division: 'Dhaka',
        district: 'Dhaka',
        address: (ad.address || `${ad.location}, Dhaka, Bangladesh`).slice(0, 240),
        bedrooms: ad.bedrooms ?? 3,
        bathrooms: ad.bathrooms ?? 3,
        sqft: ad.sqft ?? 2200,
        furnishing: ad.furnishing || 'Unfurnished',
        amenities: ['Verified Listing'],
        coverImage:
          ad.images?.[0] || '/src/assets/images/prop_banani_villa_1796953133524.jpg',
        galleryImages:
          ad.images && ad.images.length > 0
            ? ad.images
            : ['/src/assets/images/prop_banani_villa_1796953133524.jpg'],
        model3dPreset: ad.listingType === 'Rent' ? 'duplex' : 'villa',
        status: 'Available',
        isPremium: Boolean(options.isPremium),
        isFeatured: Boolean(options.isFeatured),
        isVerified: true,
        isSampleDemo: false,
        ownerUid: ad.submitterUid,
        agentName: ad.submitterName,
        agentPhone: ad.submitterPhone,
        agentEmail: ad.submitterEmail,
        viewsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'properties', propId), newProperty);
    }

    const adUpdate: Record<string, unknown> = {
      status: decision,
      paymentStatus: options.paymentStatus || ad.paymentStatus,
      updatedAt: serverTimestamp(),
    };
    if (options.adminNotes !== undefined) adUpdate.adminNotes = options.adminNotes.slice(0, 1000);
    if (options.rejectionReason !== undefined) {
      adUpdate.rejectionReason = options.rejectionReason.slice(0, 1000);
    }
    if (publishedPropertyId) adUpdate.publishedPropertyId = publishedPropertyId;

    await updateDoc(doc(db, 'advertisements', ad.id), adUpdate);

    // Send status notification to submitter
    const notifId = makeId('notif');
    await setDoc(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientUid: ad.submitterUid,
      title: `Listing ${decision}: ${ad.title}`,
      message:
        decision === 'Approved'
          ? 'Your submitted property has been verified and published on Taqwa Realtor Ltd.'
          : options.rejectionReason || options.adminNotes || `Status updated to ${decision}.`,
      type: 'approval',
      read: false,
      link: '/account',
      createdAt: serverTimestamp(),
    });

    await recordAuditLog({
      ...actor,
      action: `Advertisement ${decision}`,
      targetType: 'advertisement',
      targetId: ad.id,
      details: `${ad.title} (${ad.submitterEmail})`,
    });

    return publishedPropertyId;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Inquiries & CRM ---

export async function submitPropertyInquiry(
  inquiry: Omit<PropertyInquiry, 'id' | 'leadStatus' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = makeId('inq');
  const path = `inquiries/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      inquiryType: inquiry.inquiryType,
      name: sanitizeText(inquiry.name, 120),
      phone: sanitizeText(inquiry.phone, 32),
      email: sanitizeText(inquiry.email, 160),
      message: sanitizeText(inquiry.message, 2000),
      leadStatus: 'New',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (inquiry.propertyId && isValidFirestoreId(inquiry.propertyId)) {
      payload.propertyId = inquiry.propertyId;
    }
    if (inquiry.propertyTitle) payload.propertyTitle = sanitizeText(inquiry.propertyTitle, 180);
    if (inquiry.propertySlug) payload.propertySlug = sanitizeText(inquiry.propertySlug, 160);
    if (inquiry.preferredVisitDate) {
      payload.preferredVisitDate = sanitizeText(inquiry.preferredVisitDate, 40);
    }
    if (inquiry.submitterUid && isValidFirestoreId(inquiry.submitterUid)) {
      payload.submitterUid = inquiry.submitterUid;
    }

    await setDoc(doc(db, 'inquiries', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserInquiries(uid: string): Promise<PropertyInquiry[]> {
  const path = 'inquiries';
  try {
    const q = query(collection(db, 'inquiries'), where('submitterUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        ...(d.data() as PropertyInquiry),
        id: d.id,
        createdAt: tsToIso(d.data().createdAt),
        updatedAt: tsToIso(d.data().updatedAt),
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllInquiriesForStaff(agentOnlyUid?: string): Promise<PropertyInquiry[]> {
  const path = 'inquiries';
  try {
    const q = agentOnlyUid
      ? query(collection(db, 'inquiries'), where('assignedAgentUid', '==', agentOnlyUid), limit(100))
      : query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as PropertyInquiry),
      id: d.id,
      createdAt: tsToIso(d.data().createdAt),
      updatedAt: tsToIso(d.data().updatedAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateInquiryLead(
  inquiryId: string,
  updates: {
    leadStatus?: LeadStatus;
    assignedAgentUid?: string;
    internalNotes?: string;
  },
  actor: { uid: string; email: string; role: string },
): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.leadStatus !== undefined) payload.leadStatus = updates.leadStatus;
    if (updates.assignedAgentUid !== undefined) payload.assignedAgentUid = updates.assignedAgentUid;
    if (updates.internalNotes !== undefined) payload.internalNotes = updates.internalNotes.slice(0, 2000);
    await updateDoc(doc(db, 'inquiries', inquiryId), payload);
    await recordAuditLog({
      ...actor,
      action: 'Updated inquiry lead',
      targetType: 'inquiry',
      targetId: inquiryId,
      details: `Status: ${updates.leadStatus || 'unchanged'}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Advertising Packages & Site Content CMS ---

export async function saveAdvertisingPackage(
  pkg: Omit<AdvertisingPackage, 'updatedAt'>,
  actor: { uid: string; email: string; role: string },
): Promise<void> {
  const path = `advertisingPackages/${pkg.id}`;
  try {
    await setDoc(doc(db, 'advertisingPackages', pkg.id), {
      ...pkg,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      ...actor,
      action: 'Updated advertising package',
      targetType: 'package',
      targetId: pkg.id,
      details: `${pkg.name} — ৳${pkg.priceBdt}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSiteContent(
  content: SiteContentData,
  actor: { uid: string; email: string; role: string },
): Promise<void> {
  const path = 'siteContent/main';
  try {
    await setDoc(doc(db, 'siteContent', 'main'), {
      id: 'main',
      payload: content,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      ...actor,
      action: 'Updated website CMS content',
      targetType: 'siteContent',
      targetId: 'main',
      details: 'Updated homepage/company/testimonials/FAQs',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Staff RBAC, Notifications & Audit Logs ---

export async function fetchStaffMembers(): Promise<StaffMember[]> {
  const path = 'staff';
  try {
    const q = query(collection(db, 'staff'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as StaffMember),
      uid: d.id,
      createdAt: tsToIso(d.data().createdAt),
      updatedAt: tsToIso(d.data().updatedAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStaffMember(
  staff: { uid: string; email: string; displayName: string; phone?: string; role: StaffRole; active: boolean },
  actor: { uid: string; email: string; role: string },
): Promise<void> {
  const path = `staff/${staff.uid}`;
  try {
    const ref = doc(db, 'staff', staff.uid);
    const snap = await getDoc(ref);
    const payload: Record<string, unknown> = {
      ...staff,
      updatedAt: serverTimestamp(),
      createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp(),
    };
    if (!staff.phone) delete payload.phone;
    await setDoc(ref, payload);
    await recordAuditLog({
      ...actor,
      action: 'Updated staff RBAC role',
      targetType: 'staff',
      targetId: staff.uid,
      details: `${staff.email} -> ${staff.role} (${staff.active ? 'Active' : 'Inactive'})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchNotifications(recipientUid: string): Promise<NotificationItem[]> {
  const path = 'notifications';
  try {
    const q = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', recipientUid),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        ...(d.data() as NotificationItem),
        id: d.id,
        createdAt: tsToIso(d.data().createdAt),
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch {
    return [];
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
  }
}

export async function recordAuditLog(params: {
  uid: string;
  email: string;
  role: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
}): Promise<void> {
  const id = makeId('log');
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      actorUid: params.uid,
      actorEmail: params.email.slice(0, 160),
      actorRole: params.role.slice(0, 60),
      action: params.action.slice(0, 120),
      targetType: params.targetType.slice(0, 60),
      targetId: params.targetId.slice(0, 128),
      details: params.details.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Audit log write skipped:', err);
  }
}

export async function fetchAuditLogs(): Promise<AuditLog[]> {
  const path = 'auditLogs';
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as AuditLog),
      id: d.id,
      createdAt: tsToIso(d.data().createdAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function uploadMediaFile(file: File): Promise<string> {
  if (!file || file.size <= 0 || file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new Error('File must be between 1 byte and 6 MB.');
  }
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });

  const { authFetch } = await import('../lib/firebase');
  const res = await authFetch('/api/upload', {
    method: 'POST',
    body: JSON.stringify({
      filename: sanitizeText(file.name, 120) || 'asset',
      mimeType: file.type,
      base64Data,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Upload failed' }));
    throw new Error(err.error || 'Upload failed');
  }
  const data = (await res.json()) as { url: string };
  return sanitizeSafeUrl(data.url);
}
