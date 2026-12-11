import type {
  AdvertisementSubmission,
  Property,
  PropertyFilterState,
  PropertyInquiry,
} from '../types/realEstate';

export const DEFAULT_FILTERS: PropertyFilterState = {
  search: '',
  listingType: 'All',
  category: 'All',
  location: 'All',
  minPrice: '',
  maxPrice: '',
  bedrooms: 'Any',
  bathrooms: 'Any',
  minSqft: '',
  maxSqft: '',
  furnishing: 'All',
  availability: 'All',
  premiumOnly: false,
  sortBy: 'featured',
};

export function filterProperties(
  properties: Property[],
  filters: PropertyFilterState,
  includeHiddenStatuses = false,
): Property[] {
  const query = filters.search.trim().toLowerCase();
  const minPrice = filters.minPrice ? Number(filters.minPrice) : null;
  const maxPrice = filters.maxPrice ? Number(filters.maxPrice) : null;
  const minSqft = filters.minSqft ? Number(filters.minSqft) : null;
  const maxSqft = filters.maxSqft ? Number(filters.maxSqft) : null;

  return properties.filter((prop) => {
    if (!includeHiddenStatuses && !['Available', 'Sold', 'Rented'].includes(prop.status)) {
      return false;
    }
    if (filters.availability !== 'All' && prop.status !== filters.availability) {
      return false;
    }
    if (filters.listingType !== 'All' && prop.listingType !== filters.listingType) {
      return false;
    }
    if (filters.category !== 'All') {
      if (filters.category === 'Commercial') {
        if (!['Commercial Space', 'Office', 'Building'].includes(prop.category)) {
          return false;
        }
      } else if (prop.category !== filters.category) {
        return false;
      }
    }
    if (filters.location !== 'All' && prop.location.toLowerCase() !== filters.location.toLowerCase()) {
      return false;
    }
    if (filters.furnishing !== 'All' && prop.furnishing !== filters.furnishing) {
      return false;
    }
    if (filters.premiumOnly && !prop.isPremium) {
      return false;
    }
    if (minPrice !== null && Number.isFinite(minPrice) && prop.priceBdt < minPrice) {
      return false;
    }
    if (maxPrice !== null && Number.isFinite(maxPrice) && prop.priceBdt > maxPrice) {
      return false;
    }
    if (minSqft !== null && Number.isFinite(minSqft) && prop.sqft < minSqft) {
      return false;
    }
    if (maxSqft !== null && Number.isFinite(maxSqft) && prop.sqft > maxSqft) {
      return false;
    }
    if (filters.bedrooms !== 'Any') {
      if (filters.bedrooms === '5+') {
        if (prop.bedrooms < 5) return false;
      } else if (prop.bedrooms < Number(filters.bedrooms)) {
        return false;
      }
    }
    if (filters.bathrooms !== 'Any') {
      if (filters.bathrooms === '4+') {
        if (prop.bathrooms < 4) return false;
      } else if (prop.bathrooms < Number(filters.bathrooms)) {
        return false;
      }
    }
    if (query) {
      const haystack = `${prop.title} ${prop.location} ${prop.neighborhood || ''} ${prop.address} ${prop.category} ${prop.description}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function sortProperties(
  properties: Property[],
  sortBy: PropertyFilterState['sortBy'],
): Property[] {
  const copy = [...properties];
  switch (sortBy) {
    case 'price-asc':
      return copy.sort((a, b) => a.priceBdt - b.priceBdt);
    case 'price-desc':
      return copy.sort((a, b) => b.priceBdt - a.priceBdt);
    case 'sqft-desc':
      return copy.sort((a, b) => b.sqft - a.sqft);
    case 'newest':
      return copy.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    case 'featured':
    default:
      return copy.sort((a, b) => {
        // Available items rank ahead of Sold/Rented, then Featured/Premium
        const aAvail = a.status === 'Available' ? 1 : 0;
        const bAvail = b.status === 'Available' ? 1 : 0;
        if (aAvail !== bAvail) return bAvail - aAvail;
        const aScore = (a.isFeatured ? 2 : 0) + (a.isPremium ? 1 : 0);
        const bScore = (b.isFeatured ? 2 : 0) + (b.isPremium ? 1 : 0);
        if (aScore !== bScore) return bScore - aScore;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }
}

export function computeLocationCounts(
  properties: Property[],
  locations: string[],
): Array<{ location: string; count: number; availableCount: number }> {
  const visible = properties.filter((p) => ['Available', 'Sold', 'Rented'].includes(p.status));
  return locations.map((loc) => {
    const matching = visible.filter((p) => p.location.toLowerCase() === loc.toLowerCase());
    const availableCount = matching.filter((p) => p.status === 'Available').length;
    return { location: loc, count: matching.length, availableCount };
  });
}

export interface DashboardMetrics {
  totalProperties: number;
  availableProperties: number;
  soldProperties: number;
  rentedProperties: number;
  premiumListings: number;
  pendingSubmissions: number;
  totalInquiries: number;
  newInquiries: number;
  totalViews: number;
  categoryBreakdown: Array<{ category: string; count: number }>;
  locationViews: Array<{ location: string; views: number; listings: number }>;
}

export function computeDashboardMetrics(
  properties: Property[],
  submissions: AdvertisementSubmission[],
  inquiries: PropertyInquiry[],
): DashboardMetrics {
  const catMap = new Map<string, number>();
  const locMap = new Map<string, { views: number; listings: number }>();

  let availableProperties = 0;
  let soldProperties = 0;
  let rentedProperties = 0;
  let premiumListings = 0;
  let totalViews = 0;

  for (const prop of properties) {
    if (prop.status === 'Available') availableProperties += 1;
    if (prop.status === 'Sold') soldProperties += 1;
    if (prop.status === 'Rented') rentedProperties += 1;
    if (prop.isPremium) premiumListings += 1;
    totalViews += prop.viewsCount || 0;

    catMap.set(prop.category, (catMap.get(prop.category) || 0) + 1);
    const prev = locMap.get(prop.location) || { views: 0, listings: 0 };
    locMap.set(prop.location, {
      views: prev.views + (prop.viewsCount || 0),
      listings: prev.listings + 1,
    });
  }

  return {
    totalProperties: properties.length,
    availableProperties,
    soldProperties,
    rentedProperties,
    premiumListings,
    pendingSubmissions: submissions.filter((s) => s.status === 'Pending').length,
    totalInquiries: inquiries.length,
    newInquiries: inquiries.filter((i) => i.leadStatus === 'New').length,
    totalViews,
    categoryBreakdown: Array.from(catMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
    locationViews: Array.from(locMap.entries())
      .map(([location, val]) => ({ location, ...val }))
      .sort((a, b) => b.views - a.views),
  };
}
