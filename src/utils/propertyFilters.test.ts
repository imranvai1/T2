import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FILTERS,
  computeDashboardMetrics,
  computeLocationCounts,
  filterProperties,
  sortProperties,
} from './propertyFilters';
import type { AdvertisementSubmission, Property, PropertyInquiry } from '../types/realEstate';

const SAMPLE_PROPS: Property[] = [
  {
    id: 'p1',
    slug: 'gulshan-penthouse',
    title: 'Gulshan Lakeview Penthouse',
    description: 'Expansive duplex penthouse overlooking Gulshan Lake.',
    category: 'Penthouse',
    listingType: 'Sale',
    priceBdt: 95_000_000,
    location: 'Gulshan',
    address: 'Road 71, Gulshan-2, Dhaka',
    bedrooms: 4,
    bathrooms: 5,
    sqft: 4800,
    furnishing: 'Furnished',
    amenities: ['Private Lift', 'Rooftop Pool'],
    coverImage: '/src/assets/images/prop_gulshan_penthouse_1796953133792.jpg',
    galleryImages: [],
    status: 'Available',
    isPremium: true,
    isFeatured: true,
    isVerified: true,
    isSampleDemo: true,
    viewsCount: 420,
    createdAt: '2026-10-01T10:00:00Z',
    updatedAt: '2026-10-01T10:00:00Z',
  },
  {
    id: 'p2',
    slug: 'banani-atelier',
    title: 'Banani Terrace Residence',
    description: 'Contemporary apartment in central Banani.',
    category: 'Apartment',
    listingType: 'Rent',
    priceBdt: 185_000,
    location: 'Banani',
    address: 'Road 11, Banani, Dhaka',
    bedrooms: 3,
    bathrooms: 3,
    sqft: 2450,
    furnishing: 'Semi-Furnished',
    amenities: ['Gym', 'Parking'],
    coverImage: '/src/assets/images/prop_banani_villa_1796953133524.jpg',
    galleryImages: [],
    status: 'Available',
    isPremium: false,
    isFeatured: true,
    isVerified: false,
    isSampleDemo: true,
    viewsCount: 210,
    createdAt: '2026-11-01T10:00:00Z',
    updatedAt: '2026-11-01T10:00:00Z',
  },
  {
    id: 'p3',
    slug: 'baridhara-sold-duplex',
    title: 'Baridhara Diplomatic Duplex',
    description: 'Completed luxury duplex in Baridhara.',
    category: 'Duplex',
    listingType: 'Sale',
    priceBdt: 72_000_000,
    location: 'Baridhara',
    address: 'Park Road, Baridhara, Dhaka',
    bedrooms: 5,
    bathrooms: 5,
    sqft: 4100,
    furnishing: 'Unfurnished',
    amenities: ['Security'],
    coverImage: '/src/assets/images/prop_baridhara_duplex_1796953133539.jpg',
    galleryImages: [],
    status: 'Sold',
    isPremium: true,
    isFeatured: false,
    isVerified: true,
    isSampleDemo: true,
    viewsCount: 180,
    createdAt: '2026-09-01T10:00:00Z',
    updatedAt: '2026-09-01T10:00:00Z',
  },
  {
    id: 'p4',
    slug: 'draft-hidden',
    title: 'Unpublished Draft Flat',
    description: 'Draft property not visible publicly.',
    category: 'Residential Flat',
    listingType: 'Sale',
    priceBdt: 25_000_000,
    location: 'Gulshan',
    address: 'Road 44, Gulshan, Dhaka',
    bedrooms: 3,
    bathrooms: 3,
    sqft: 1850,
    furnishing: 'Unfurnished',
    amenities: [],
    coverImage: '/src/assets/images/prop_banani_villa_1796953133524.jpg',
    galleryImages: [],
    status: 'Draft',
    isPremium: false,
    isFeatured: false,
    isVerified: false,
    isSampleDemo: true,
    viewsCount: 10,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
  },
];

test('filterProperties excludes Draft/Pending listings from public view', () => {
  const publicResults = filterProperties(SAMPLE_PROPS, DEFAULT_FILTERS, false);
  assert.equal(publicResults.length, 3);
  assert.equal(publicResults.some((p) => p.id === 'p4'), false);
});

test('filterProperties filters accurately by location, listingType, bedrooms, and price range', () => {
  const results = filterProperties(SAMPLE_PROPS, {
    ...DEFAULT_FILTERS,
    location: 'Gulshan',
    listingType: 'Sale',
    bedrooms: '4',
    minPrice: '80000000',
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].id, 'p1');
});

test('filterProperties handles Commercial group and Land category cleanly', () => {
  const commercialAndLand: Property[] = [
    ...SAMPLE_PROPS,
    {
      ...SAMPLE_PROPS[0],
      id: 'p-office',
      slug: 'banani-office',
      title: 'Banani Office Tower',
      category: 'Office',
      status: 'Available',
    },
    {
      ...SAMPLE_PROPS[0],
      id: 'p-land',
      slug: 'bashundhara-plot',
      title: 'Bashundhara Corner Plot',
      category: 'Land',
      status: 'Available',
    },
  ];
  const comm = filterProperties(commercialAndLand, { ...DEFAULT_FILTERS, category: 'Commercial' });
  assert.equal(comm.length, 1);
  assert.equal(comm[0].id, 'p-office');

  const lands = filterProperties(commercialAndLand, { ...DEFAULT_FILTERS, category: 'Land' });
  assert.equal(lands.length, 1);
  assert.equal(lands[0].id, 'p-land');
});

test('sortProperties prioritizes Available listings before Sold in featured sort', () => {
  const sorted = sortProperties(
    SAMPLE_PROPS.filter((p) => p.status !== 'Draft'),
    'featured',
  );
  assert.equal(sorted[0].status, 'Available');
  assert.equal(sorted[sorted.length - 1].id, 'p3');
});

test('computeLocationCounts accurately counts visible properties per Dhaka area', () => {
  const counts = computeLocationCounts(SAMPLE_PROPS, ['Gulshan', 'Banani', 'Baridhara', 'Uttara']);
  assert.deepEqual(counts, [
    { location: 'Gulshan', count: 1, availableCount: 1 },
    { location: 'Banani', count: 1, availableCount: 1 },
    { location: 'Baridhara', count: 1, availableCount: 0 },
    { location: 'Uttara', count: 0, availableCount: 0 },
  ]);
});

test('computeDashboardMetrics aggregates real property, submission, and inquiry metrics', () => {
  const subs: AdvertisementSubmission[] = [
    {
      id: 'ad1',
      submitterUid: 'u1',
      submitterName: 'Tariq',
      submitterPhone: '+8801711000000',
      submitterEmail: 'tariq@example.com',
      ownershipInfo: 'Direct Owner',
      title: 'Niketon Flat',
      category: 'Apartment',
      listingType: 'Sale',
      location: 'Niketon',
      priceBdt: 22_000_000,
      description: 'Spacious flat.',
      images: [],
      documents: [],
      packageId: 'pkg-basic',
      packageName: 'Basic',
      packagePriceBdt: 5000,
      paymentStatus: 'Unpaid',
      status: 'Pending',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ];
  const inquiries: PropertyInquiry[] = [
    {
      id: 'inq1',
      inquiryType: 'Property',
      name: 'Nadia',
      phone: '+8801811000000',
      email: 'nadia@example.com',
      message: 'Schedule visit',
      leadStatus: 'New',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ];

  const metrics = computeDashboardMetrics(SAMPLE_PROPS, subs, inquiries);
  assert.equal(metrics.totalProperties, 4);
  assert.equal(metrics.availableProperties, 2);
  assert.equal(metrics.soldProperties, 1);
  assert.equal(metrics.pendingSubmissions, 1);
  assert.equal(metrics.newInquiries, 1);
  assert.equal(metrics.totalViews, 820);
});
