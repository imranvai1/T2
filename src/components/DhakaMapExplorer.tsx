import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  CollisionBehavior,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DHAKA_LOCATIONS, IMG_HERO } from '../data/seedData';
import type { Property } from '../types/realEstate';
import { formatBdtPrice } from '../utils/formatters';
import {
  computeLocationCounts,
  DEFAULT_FILTERS,
  filterProperties,
} from '../utils/propertyFilters';
import { sanitizeSafeUrl } from '../utils/validation';

const GMP_ATTRIBUTION = ['gmp_mcp_codeassist_v1_aistudio'];
const DHAKA_CENTER = { lat: 23.7937, lng: 90.4066 };

interface PropertyMarkerItemProps {
  property: Property;
  selected: boolean;
  onSelect: (property: Property, marker: google.maps.marker.AdvancedMarkerElement) => void;
}

const PropertyMarkerItem: React.FC<PropertyMarkerItemProps> = ({
  property,
  selected,
  onSelect,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  if (typeof property.lat !== 'number' || typeof property.lng !== 'number') {
    return null;
  }

  const label = formatBdtPrice(property.priceBdt, property.listingType)
    .replace('BDT ', '৳')
    .replace('/mo', '/m');

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: property.lat, lng: property.lng }}
      zIndex={selected ? 1000 : property.isPremium ? 20 : 10}
      collisionBehavior={CollisionBehavior.OPTIONAL_AND_HIDES_LOWER_PRIORITY}
      title={property.title}
      onClick={() => {
        if (marker) {
          onSelect(property, marker);
        }
      }}
    >
      <div
        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-tight tabular-nums shadow-lg transition-transform duration-200 cursor-pointer border ${
          selected
            ? 'scale-110 bg-[#B99B65] text-[#18221B] border-[#18221B]'
            : 'bg-[#18221B]/95 text-[#F5F3ED] border-[#B99B65]/60 hover:scale-105 hover:bg-[#263329]'
        }`}
      >
        {label}
      </div>
    </AdvancedMarker>
  );
};

interface MapCameraSyncProps {
  center: { lat: number; lng: number } | null;
  zoom?: number;
}

const MapCameraSync: React.FC<MapCameraSyncProps> = ({ center, zoom }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !center) return;
    map.panTo(center);
    if (typeof zoom === 'number') {
      map.setZoom(zoom);
    }
  }, [map, center, zoom]);

  return null;
};

interface DhakaMapExplorerProps {
  filteredItems?: Property[];
}

export const DhakaMapExplorer: React.FC<DhakaMapExplorerProps> = ({ filteredItems }) => {
  const { properties, siteContent, filters, setFilters, navigate } = useApp();
  const loadingStatus = useApiLoadingStatus();
  const hasApiKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);

  const [selectedLoc, setSelectedLoc] = useState<string>('All');
  const [cameraTarget, setCameraTarget] = useState<{
    center: { lat: number; lng: number };
    zoom: number;
  } | null>(null);
  const [selectedProp, setSelectedProp] = useState<Property | null>(null);
  const [selectedMarker, setSelectedMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);

  const activeProperties = useMemo(() => {
    if (filteredItems) return filteredItems;
    return filterProperties(properties, filters, false);
  }, [filteredItems, properties, filters]);

  const counts = useMemo(
    () => computeLocationCounts(properties, siteContent.configuredLocations),
    [properties, siteContent.configuredLocations],
  );

  // Plain object dictionary to avoid JavaScript global Map shadowing
  const countByLocation = useMemo(() => {
    const mapObj: Record<string, { count: number; availableCount: number }> = {};
    for (const item of counts) {
      mapObj[item.location.toLowerCase()] = {
        count: item.count,
        availableCount: item.availableCount,
      };
    }
    return mapObj;
  }, [counts]);

  const mapProperties = useMemo(() => {
    if (selectedLoc === 'All') return activeProperties;
    return activeProperties.filter(
      (p) => p.location.toLowerCase() === selectedLoc.toLowerCase(),
    );
  }, [activeProperties, selectedLoc]);

  const handleSelectNeighborhood = useCallback((locName: string) => {
    setSelectedLoc(locName);
    setSelectedProp(null);
    setSelectedMarker(null);
    if (locName === 'All') {
      setCameraTarget({ center: DHAKA_CENTER, zoom: 12 });
      return;
    }
    const meta = DHAKA_LOCATIONS.find(
      (l) => l.name.toLowerCase() === locName.toLowerCase(),
    );
    if (meta) {
      setCameraTarget({ center: { lat: meta.lat, lng: meta.lng }, zoom: 14 });
    }
  }, []);

  const handleMarkerClick = useCallback(
    (prop: Property, marker: google.maps.marker.AdvancedMarkerElement) => {
      setSelectedProp(prop);
      setSelectedMarker(marker);
    },
    [],
  );

  const handleCloseInfo = useCallback(() => {
    setSelectedProp(null);
    setSelectedMarker(null);
  }, []);

  const goFilterLocation = (locName: string) => {
    setFilters({ ...DEFAULT_FILTERS, location: locName === 'All' ? 'All' : locName });
    navigate(
      locName === 'All' ? '/properties' : `/properties?location=${encodeURIComponent(locName)}`,
    );
  };

  const mapUnavailable =
    !hasApiKey ||
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Google Maps Canvas */}
      <div className="lg:col-span-8 flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#222E25]">
        {/* Top Neighborhood Pill Strip */}
        <div className="no-scrollbar flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 overflow-x-auto">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectNeighborhood('All')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedLoc === 'All'
                  ? 'bg-[#F5F3ED] text-[#18221B]'
                  : 'bg-white/8 text-[#C5D0C4] hover:bg-white/15 hover:text-white'
              }`}
            >
              All Dhaka ({activeProperties.length})
            </button>
            {siteContent.configuredLocations.slice(0, 7).map((loc) => {
              const info = countByLocation[loc.toLowerCase()];
              const active = selectedLoc.toLowerCase() === loc.toLowerCase();
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => handleSelectNeighborhood(loc)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#B99B65] text-[#18221B] font-semibold'
                      : 'bg-white/6 text-[#C5D0C4] hover:bg-white/14 hover:text-white'
                  }`}
                >
                  {loc} ({info?.count ?? 0})
                </button>
              );
            })}
          </div>
        </div>

        {/* Map Container with explicit non-zero height (CF2) */}
        <div className="relative h-[340px] sm:h-[420px] lg:h-[460px] w-full bg-[#18221B]">
          {mapUnavailable ? (
            <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center text-[#F5F3ED]">
              <MapPin className="h-8 w-8 text-[#B99B65]" />
              <h3 className="mt-3 font-serif text-2xl">Dhaka Corridor Explorer</h3>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-[#C5D0C4]">
                Select any neighborhood above or on the directory list to inspect verified Dhaka
                listings across Gulshan, Banani, Baridhara, Bashundhara, and Uttara.
              </p>
              <button
                type="button"
                onClick={() =>
                  goFilterLocation(selectedLoc === 'All' ? 'Gulshan' : selectedLoc)
                }
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#F5F3ED] px-5 py-2.5 text-xs font-semibold text-[#18221B] hover:bg-white cursor-pointer"
              >
                <span>Browse {selectedLoc === 'All' ? 'Gulshan' : selectedLoc}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={DHAKA_CENTER}
              defaultZoom={12}
              gestureHandling="greedy"
              disableDefaultUI={false}
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={GMP_ATTRIBUTION}
              style={{ width: '100%', height: '100%' }}
            >
              <MapCameraSync center={cameraTarget?.center ?? null} zoom={cameraTarget?.zoom} />

              {mapProperties.map((prop) => (
                <PropertyMarkerItem
                  key={prop.id}
                  property={prop}
                  selected={selectedProp?.id === prop.id}
                  onSelect={handleMarkerClick}
                />
              ))}

              {selectedProp && selectedMarker && (
                <InfoWindow anchor={selectedMarker} onCloseClick={handleCloseInfo}>
                  <div className="w-60 text-[#18221B] p-0.5">
                    <img
                      src={sanitizeSafeUrl(selectedProp.coverImage, IMG_HERO)}
                      alt={selectedProp.title}
                      className="h-28 w-full rounded-lg object-cover"
                    />
                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-[#6B7A6F]">
                      {selectedProp.listingType} · {selectedProp.location}
                    </p>
                    <h4 className="mt-0.5 font-serif text-sm font-semibold leading-snug text-[#18221B]">
                      {selectedProp.title}
                    </h4>
                    <p className="mt-1 text-xs font-bold tabular-nums text-[#18221B]">
                      {formatBdtPrice(selectedProp.priceBdt, selectedProp.listingType)}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(`/properties/${selectedProp.slug}`)}
                      className="mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-full bg-[#18221B] py-1.5 text-[11px] font-semibold text-[#F5F3ED] hover:bg-[#263329] cursor-pointer"
                    >
                      <span>View Details</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          )}
        </div>
      </div>

      {/* Right Rail: Synced Dhaka Listing & Neighborhood List */}
      <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-white/12 bg-[#222E25] p-5 text-[#F5F3ED]">
        <div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B99B65]">
                {selectedLoc === 'All' ? 'All Dhaka' : `${selectedLoc} Area`}
              </p>
              <h3 className="mt-0.5 font-serif text-2xl font-medium">
                {mapProperties.length} {mapProperties.length === 1 ? 'Listing' : 'Listings'}
              </h3>
            </div>
            {selectedLoc !== 'All' && (
              <button
                type="button"
                onClick={() => goFilterLocation(selectedLoc)}
                className="inline-flex items-center gap-1 rounded-full bg-[#F5F3ED] px-3.5 py-1.5 text-[11px] font-semibold text-[#18221B] hover:bg-white cursor-pointer"
              >
                <span>Show Area</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="mt-4 max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
            {mapProperties.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#C5D0C4]">
                No listings match this zone filter. Select All Dhaka above.
              </p>
            ) : (
              mapProperties.map((prop) => (
                <button
                  key={prop.id}
                  type="button"
                  onClick={() => {
                    if (typeof prop.lat === 'number' && typeof prop.lng === 'number') {
                      setCameraTarget({ center: { lat: prop.lat, lng: prop.lng }, zoom: 15 });
                      setSelectedProp(prop);
                    }
                  }}
                  className={`group flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                    selectedProp?.id === prop.id
                      ? 'border-[#B99B65] bg-[#2F3E33]'
                      : 'border-white/8 bg-[#18221B]/60 hover:border-white/25 hover:bg-[#263329]'
                  }`}
                >
                  <img
                    src={sanitizeSafeUrl(prop.coverImage, IMG_HERO)}
                    alt={prop.title}
                    className="h-14 w-16 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-wider text-[#B99B65]">
                      {prop.location} · {prop.category}
                    </p>
                    <p className="truncate text-xs font-semibold text-[#F5F3ED]">{prop.title}</p>
                    <p className="mt-0.5 text-xs font-medium text-[#C5D0C4] tabular-nums">
                      {formatBdtPrice(prop.priceBdt, prop.listingType)}
                    </p>
                  </div>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/properties/${prop.slug}`);
                    }}
                    title="Open listing"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#F5F3ED] group-hover:bg-[#F5F3ED] group-hover:text-[#18221B] transition-colors"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => goFilterLocation(selectedLoc)}
          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#F5F3ED] py-2.5 text-xs font-semibold text-[#18221B] hover:bg-white transition-colors cursor-pointer"
        >
          <span>See All Listings</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
