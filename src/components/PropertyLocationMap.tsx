import React, { useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
} from '@vis.gl/react-google-maps';
import { MapPin } from 'lucide-react';

interface PropertyLocationMapProps {
  title: string;
  address: string;
  location: string;
  lat?: number;
  lng?: number;
}

const GMP_ATTRIBUTION = ['gmp_mcp_codeassist_v1_aistudio'];

export const PropertyLocationMap: React.FC<PropertyLocationMapProps> = ({
  title,
  address,
  location,
  lat = 23.7937,
  lng = 90.4066,
}) => {
  const status = useApiLoadingStatus();
  const hasKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  if (
    !hasKey ||
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="flex h-[420px] w-full flex-col items-center justify-center rounded-2xl border border-[#18221B]/15 bg-[#222E25] p-6 text-center text-[#F5F3ED]">
        <MapPin className="h-8 w-8 text-[#B99B65]" />
        <p className="mt-3 font-serif text-2xl">{location}, Dhaka</p>
        <p className="mt-1 text-xs text-[#C5D0C4]">{address}</p>
      </div>
    );
  }

  return (
    <div className="h-[440px] w-full overflow-hidden rounded-2xl border border-[#18221B]/12 bg-[#18221B]">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={{ lat, lng }}
        defaultZoom={15}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        internalUsageAttributionIds={GMP_ATTRIBUTION}
        style={{ width: '100%', height: '100%' }}
      >
        <AdvancedMarker
          ref={markerRef}
          position={{ lat, lng }}
          title={title}
          onClick={() => setInfoOpen((v) => !v)}
        >
          <Pin background="#18221B" borderColor="#B99B65" glyphColor="#F5F3ED" />
        </AdvancedMarker>

        {infoOpen && marker && (
          <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)}>
            <div className="min-w-[190px] max-w-[240px] pr-3 text-[#18221B]">
              <p className="font-serif text-sm font-semibold leading-snug">{title}</p>
              <p className="mt-1 text-xs text-[#6B7A6F] leading-relaxed">{address}</p>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
};
