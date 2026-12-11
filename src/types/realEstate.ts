export type PropertyCategory =
  | 'Apartment'
  | 'Residential Flat'
  | 'Duplex'
  | 'Penthouse'
  | 'Luxury Residence'
  | 'Commercial Space'
  | 'Office'
  | 'Land'
  | 'Building';

export type ListingType = 'Sale' | 'Rent';

export type FurnishingStatus = 'Furnished' | 'Semi-Furnished' | 'Unfurnished';

export type PropertyStatus =
  | 'Available'
  | 'Sold'
  | 'Rented'
  | 'Pending Approval'
  | 'Rejected'
  | 'Draft'
  | 'Archived';

export type Model3DPreset = 'penthouse' | 'villa' | 'tower' | 'duplex' | 'none';

export type DhakaLocation =
  | 'Gulshan'
  | 'Banani'
  | 'Baridhara'
  | 'Bashundhara'
  | 'Dhanmondi'
  | 'Uttara'
  | 'Mirpur'
  | 'Mohammadpur'
  | 'Niketon'
  | 'Other';

export type UserRole =
  | 'Customer'
  | 'Property Owner'
  | 'Agent'
  | 'Property Manager'
  | 'Content Manager'
  | 'Super Admin';

export type StaffRole = 'Super Admin' | 'Property Manager' | 'Content Manager' | 'Agent';

export interface NearbyFacility {
  name: string;
  category: 'School' | 'Hospital' | 'Shopping' | 'Transit' | 'Park' | 'Diplomatic';
  distance: string;
}

export interface Property {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: PropertyCategory;
  listingType: ListingType;
  priceBdt: number;
  location: DhakaLocation | string;
  neighborhood?: string;
  division?: string;
  district?: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  floorNumber?: string;
  totalFloors?: number;
  parking?: number;
  furnishing: FurnishingStatus;
  amenities: string[];
  coverImage: string;
  galleryImages: string[];
  floorPlanUrl?: string;
  videoTourUrl?: string;
  virtualTour360Url?: string;
  model3dPreset?: Model3DPreset;
  model3dUrl?: string;
  nearbyFacilities?: NearbyFacility[];
  lat?: number;
  lng?: number;
  status: PropertyStatus;
  isPremium: boolean;
  isFeatured: boolean;
  isVerified: boolean;
  isSampleDemo: boolean;
  ownerUid?: string;
  agentUid?: string;
  agentName?: string;
  agentPhone?: string;
  agentEmail?: string;
  seoTitle?: string;
  seoDescription?: string;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyFilterState {
  search: string;
  listingType: 'All' | ListingType;
  category: 'All' | 'Commercial' | PropertyCategory;
  location: 'All' | string;
  minPrice: string;
  maxPrice: string;
  bedrooms: 'Any' | '1' | '2' | '3' | '4' | '5+';
  bathrooms: 'Any' | '1' | '2' | '3' | '4+';
  minSqft: string;
  maxSqft: string;
  furnishing: 'All' | FurnishingStatus;
  availability: 'All' | 'Available' | 'Sold' | 'Rented';
  premiumOnly: boolean;
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'newest' | 'sqft-desc';
}

export interface AdvertisingPackage {
  id: string;
  name: string;
  subtitle?: string;
  priceBdt: number;
  durationDays: number;
  featuredIncluded: boolean;
  premiumIncluded: boolean;
  features: string[];
  active: boolean;
  sortOrder: number;
  updatedAt: string;
}

export type AdSubmissionStatus = 'Pending' | 'Approved' | 'Rejected' | 'Corrections Requested';
export type AdPaymentStatus = 'Unpaid' | 'Pending Verification' | 'Paid';

export interface AdvertisementSubmission {
  id: string;
  submitterUid: string;
  submitterName: string;
  submitterPhone: string;
  submitterEmail: string;
  ownershipInfo: string;
  title: string;
  category: PropertyCategory | string;
  listingType: ListingType;
  location: string;
  address?: string;
  priceBdt: number;
  bedrooms?: number;
  bathrooms?: number;
  sqft?: number;
  furnishing?: FurnishingStatus;
  description: string;
  images: string[];
  documents: string[];
  packageId: string;
  packageName: string;
  packagePriceBdt: number;
  paymentReference?: string;
  paymentStatus: AdPaymentStatus;
  status: AdSubmissionStatus;
  adminNotes?: string;
  rejectionReason?: string;
  publishedPropertyId?: string;
  createdAt: string;
  updatedAt: string;
}

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Site Visit Scheduled'
  | 'Negotiating'
  | 'Closed'
  | 'Archived';

export interface PropertyInquiry {
  id: string;
  propertyId?: string;
  propertyTitle?: string;
  propertySlug?: string;
  inquiryType: 'Property' | 'General' | 'Valuation' | 'Consultation';
  submitterUid?: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  preferredVisitDate?: string;
  assignedAgentUid?: string;
  leadStatus: LeadStatus;
  internalNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role: UserRole;
  companyName?: string;
  bio?: string;
  photoUrl?: string;
  wishlist: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StaffMember {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role: StaffRole;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  recipientUid: string;
  title: string;
  message: string;
  type: 'submission' | 'approval' | 'inquiry' | 'system';
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  organization: string;
  location: string;
  quote: string;
  outcome: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SiteContentData {
  heroHeadline: string;
  heroSubheadline: string;
  heroImage: string;
  ctaHeadline: string;
  ctaImage: string;
  companyName: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  officeAddress: string;
  measurementUnit: 'sqft' | 'katha';
  configuredLocations: string[];
  testimonials: TestimonialItem[];
  faqs: FaqItem[];
}
