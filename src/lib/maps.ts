// ============================================================================
// UTILIDADES DE GOOGLE MAPS (sin dependencias externas)
// Soporta:
// - Modo interactivo completo (pin arrastrable + Places Autocomplete) cuando
//   existe NEXT_PUBLIC_GOOGLE_MAPS_API_KEY.
// - Modo inmediato (GPS + vista previa embebida + links de Google Maps) aún
//   sin configurar API key.
// ============================================================================

export interface LatLngLiteral {
  lat: number;
  lng: number;
}

export interface GoogleMapsLatLng {
  lat(): number;
  lng(): number;
}

export interface GoogleMapsEventListener {
  remove(): void;
}

export interface GoogleMapsMap {
  setCenter(center: LatLngLiteral): void;
  setZoom(zoom: number): void;
  addListener(
    eventName: string,
    handler: (event: { latLng?: GoogleMapsLatLng }) => void
  ): GoogleMapsEventListener;
}

export interface GoogleMapsMarker {
  setPosition(position: LatLngLiteral): void;
  getPosition(): GoogleMapsLatLng | null | undefined;
  addListener(
    eventName: string,
    handler: (event: { latLng?: GoogleMapsLatLng }) => void
  ): GoogleMapsEventListener;
  setMap(map: GoogleMapsMap | null): void;
}

export interface GoogleMapsAutocomplete {
  addListener(eventName: string, handler: () => void): GoogleMapsEventListener;
  getPlace(): {
    formatted_address?: string;
    name?: string;
    geometry?: { location?: GoogleMapsLatLng };
  };
}

export interface GoogleMapsGeocoderResult {
  formatted_address?: string;
}

export interface GoogleMapsNamespace {
  Map: new (
    el: HTMLElement,
    opts: {
      center: LatLngLiteral;
      zoom: number;
      disableDefaultUI?: boolean;
      zoomControl?: boolean;
      streetViewControl?: boolean;
      mapTypeControl?: boolean;
      fullscreenControl?: boolean;
      clickableIcons?: boolean;
    }
  ) => GoogleMapsMap;
  Marker: new (opts: {
    position: LatLngLiteral;
    map: GoogleMapsMap;
    draggable?: boolean;
    title?: string;
  }) => GoogleMapsMarker;
  Geocoder: new () => {
    geocode(
      request: { location: LatLngLiteral },
      callback: (
        results: GoogleMapsGeocoderResult[] | null,
        status: string
      ) => void
    ): void;
  };
  places?: {
    Autocomplete: new (
      input: HTMLInputElement,
      opts?: {
        types?: string[];
        componentRestrictions?: { country: string | string[] };
        fields?: string[];
      }
    ) => GoogleMapsAutocomplete;
  };
}

declare global {
  interface Window {
    google?: {
      maps?: GoogleMapsNamespace;
    };
  }
}

export function getGoogleMapsApiKey(): string {
  return process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? '';
}

export function buildGoogleMapsPinUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export function buildGoogleMapsAddressUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    address.trim()
  )}`;
}

export function buildGoogleMapsEmbedUrl(params: {
  lat?: number;
  lng?: number;
  address?: string;
  fallbackCenter: LatLngLiteral;
}): string {
  const { lat, lng, address, fallbackCenter } = params;
  let query: string;
  if (typeof lat === 'number' && typeof lng === 'number') {
    query = `${lat.toFixed(6)},${lng.toFixed(6)}`;
  } else if (address && address.trim().length >= 3) {
    query = address.trim();
  } else {
    query = `${fallbackCenter.lat},${fallbackCenter.lng}`;
  }
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=16&output=embed`;
}

let loaderPromise: Promise<GoogleMapsNamespace | null> | null = null;

export function loadGoogleMapsJs(
  apiKey: string
): Promise<GoogleMapsNamespace | null> {
  if (typeof window === 'undefined' || !apiKey) {
    return Promise.resolve(null);
  }
  if (window.google?.maps) {
    return Promise.resolve(window.google.maps);
  }
  if (loaderPromise) {
    return loaderPromise;
  }

  loaderPromise = new Promise((resolve) => {
    const existing = document.getElementById('bo-google-maps-sdk');
    if (existing) {
      existing.addEventListener('load', () =>
        resolve(window.google?.maps ?? null)
      );
      existing.addEventListener('error', () => resolve(null));
      return;
    }

    const script = document.createElement('script');
    script.id = 'bo-google-maps-sdk';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&libraries=places&language=es&region=AR`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google?.maps ?? null);
    script.onerror = () => {
      loaderPromise = null;
      resolve(null);
    };
    document.head.appendChild(script);
  });

  return loaderPromise;
}

/**
 * Geocodificación inversa: usa Google Geocoder si el SDK está cargado,
 * o cae a Nominatim (OpenStreetMap) como respaldo gratuito.
 */
export async function reverseGeocodeLocation(
  lat: number,
  lng: number
): Promise<string | null> {
  if (typeof window !== 'undefined' && window.google?.maps?.Geocoder) {
    const googleAddr = await new Promise<string | null>((resolve) => {
      try {
        const geocoder = new window.google!.maps!.Geocoder();
        geocoder.geocode({ location: { lat, lng } }, (results, status) => {
          if (status === 'OK' && results && results[0]?.formatted_address) {
            resolve(results[0].formatted_address);
          } else {
            resolve(null);
          }
        });
      } catch {
        resolve(null);
      }
    });
    if (googleAddr) return googleAddr;
  }

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        String(lat)
      )}&lon=${encodeURIComponent(String(lng))}&accept-language=es`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      display_name?: string;
      address?: {
        road?: string;
        house_number?: string;
        suburb?: string;
        neighbourhood?: string;
        city?: string;
        town?: string;
      };
    };
    const addr = data.address;
    if (addr?.road) {
      const street = addr.house_number
        ? `${addr.road} ${addr.house_number}`
        : addr.road;
      const area = addr.neighbourhood || addr.suburb || addr.city || addr.town;
      return area ? `${street}, ${area}` : street;
    }
    return data.display_name ?? null;
  } catch {
    return null;
  }
}
