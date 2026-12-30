'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Map as MapIcon,
  X,
} from 'lucide-react';
import {
  buildGoogleMapsAddressUrl,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsPinUrl,
  getGoogleMapsApiKey,
  loadGoogleMapsJs,
  reverseGeocodeLocation,
  type GoogleMapsMap,
  type GoogleMapsMarker,
  type GoogleMapsNamespace,
  type LatLngLiteral,
} from '@/lib/maps';

export interface DeliveryLocationPatch {
  direccionEnvio?: string;
  direccionReferencia?: string;
  direccionLat?: number;
  direccionLng?: number;
  direccionMapsUrl?: string;
}

interface DeliveryLocationPickerProps {
  inputRef?: React.RefObject<HTMLInputElement | null>;
  address: string;
  reference?: string;
  lat?: number;
  lng?: number;
  mapsUrl?: string;
  defaultCenter: LatLngLiteral;
  error?: string;
  onChange: (patch: DeliveryLocationPatch) => void;
}

export function DeliveryLocationPicker({
  inputRef,
  address,
  reference = '',
  lat,
  lng,
  mapsUrl,
  defaultCenter,
  error,
  onChange,
}: DeliveryLocationPickerProps) {
  const apiKey = useMemo(() => getGoogleMapsApiKey(), []);
  const [showMap, setShowMap] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [sdk, setSdk] = useState<GoogleMapsNamespace | null>(null);
  const [sdkTried, setSdkTried] = useState(false);

  const localInputRef = useRef<HTMLInputElement>(null);
  const effectiveInputRef = inputRef ?? localInputRef;
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<GoogleMapsMap | null>(null);
  const markerInstanceRef = useRef<GoogleMapsMarker | null>(null);

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const hasPin = typeof lat === 'number' && typeof lng === 'number';
  const resolvedMapsUrl =
    mapsUrl ||
    (hasPin
      ? buildGoogleMapsPinUrl(lat!, lng!)
      : address.trim().length >= 3
      ? buildGoogleMapsAddressUrl(address)
      : '');

  // Carga del SDK oficial de Google Maps si hay API Key configurada
  useEffect(() => {
    if (!apiKey || sdkTried) return;
    let cancelled = false;
    loadGoogleMapsJs(apiKey).then((maps) => {
      if (cancelled) return;
      setSdk(maps);
      setSdkTried(true);
    });
    return () => {
      cancelled = true;
    };
  }, [apiKey, sdkTried]);

  // Places Autocomplete en el campo de dirección cuando el SDK está disponible
  useEffect(() => {
    const inputEl = effectiveInputRef.current;
    if (!sdk?.places?.Autocomplete || !inputEl) return;

    const autocomplete = new sdk.places.Autocomplete(inputEl, {
      types: ['address'],
      componentRestrictions: { country: 'ar' },
      fields: ['formatted_address', 'name', 'geometry'],
    });

    const listener = autocomplete.addListener('place_changed', () => {
      const place = autocomplete.getPlace();
      const loc = place.geometry?.location;
      const formatted = place.formatted_address || place.name || inputEl.value;
      if (loc) {
        const nextLat = loc.lat();
        const nextLng = loc.lng();
        onChangeRef.current({
          direccionEnvio: formatted,
          direccionLat: nextLat,
          direccionLng: nextLng,
          direccionMapsUrl: buildGoogleMapsPinUrl(nextLat, nextLng),
        });
        setGeoError(null);
      } else if (formatted) {
        onChangeRef.current({
          direccionEnvio: formatted,
          direccionLat: undefined,
          direccionLng: undefined,
          direccionMapsUrl: buildGoogleMapsAddressUrl(formatted),
        });
      }
    });

    return () => {
      listener.remove();
    };
  }, [sdk, effectiveInputRef]);

  const applyPinCoords = useCallback(async (nextLat: number, nextLng: number) => {
    const nextUrl = buildGoogleMapsPinUrl(nextLat, nextLng);
    onChangeRef.current({
      direccionLat: nextLat,
      direccionLng: nextLng,
      direccionMapsUrl: nextUrl,
    });
    const resolvedAddress = await reverseGeocodeLocation(nextLat, nextLng);
    if (resolvedAddress) {
      onChangeRef.current({
        direccionEnvio: resolvedAddress,
        direccionLat: nextLat,
        direccionLng: nextLng,
        direccionMapsUrl: nextUrl,
      });
    }
  }, []);

  // Mapa interactivo Google Maps (click + marcador arrastrable)
  useEffect(() => {
    if (!showMap || !sdk || !mapContainerRef.current) return;

    const center: LatLngLiteral = hasPin
      ? { lat: lat!, lng: lng! }
      : defaultCenter;

    if (!mapInstanceRef.current) {
      const map = new sdk.Map(mapContainerRef.current, {
        center,
        zoom: 16,
        disableDefaultUI: true,
        zoomControl: true,
        fullscreenControl: false,
        mapTypeControl: false,
        streetViewControl: false,
        clickableIcons: false,
      });

      const marker = new sdk.Marker({
        position: center,
        map,
        draggable: true,
        title: 'Ubicación de entrega',
      });

      map.addListener('click', (e) => {
        if (!e.latLng) return;
        const nextLat = e.latLng.lat();
        const nextLng = e.latLng.lng();
        marker.setPosition({ lat: nextLat, lng: nextLng });
        void applyPinCoords(nextLat, nextLng);
      });

      marker.addListener('dragend', () => {
        const pos = marker.getPosition();
        if (!pos) return;
        void applyPinCoords(pos.lat(), pos.lng());
      });

      mapInstanceRef.current = map;
      markerInstanceRef.current = marker;
    } else {
      mapInstanceRef.current.setCenter(center);
      markerInstanceRef.current?.setPosition(center);
    }
  }, [showMap, sdk, hasPin, lat, lng, defaultCenter, applyPinCoords]);

  // Limpiar instancias cuando se colapsa el mapa
  useEffect(() => {
    if (!showMap) {
      markerInstanceRef.current?.setMap(null);
      markerInstanceRef.current = null;
      mapInstanceRef.current = null;
    }
  }, [showMap]);

  const handleUseGps = () => {
    setGeoError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Tu navegador no permite obtener la ubicación GPS.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        setShowMap(true);
        await applyPinCoords(nextLat, nextLng);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setGeoError(
          'No pudimos acceder al GPS. Verificá los permisos o escribí tu dirección abajo.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleClearPin = () => {
    onChange({
      direccionLat: undefined,
      direccionLng: undefined,
      direccionMapsUrl:
        address.trim().length >= 3
          ? buildGoogleMapsAddressUrl(address)
          : undefined,
    });
  };

  const embedUrl = useMemo(
    () =>
      buildGoogleMapsEmbedUrl({
        lat,
        lng,
        address,
        fallbackCenter: defaultCenter,
      }),
    [lat, lng, address, defaultCenter]
  );

  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-semibold text-muted">
        Dirección de entrega (Google Maps) *
        <div className="relative mt-1">
          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-accent" />
          <input
            ref={effectiveInputRef}
            type="text"
            value={address}
            onChange={(e) => {
              const value = e.target.value;
              onChange({
                direccionEnvio: value,
                direccionLat: undefined,
                direccionLng: undefined,
                direccionMapsUrl:
                  value.trim().length >= 3
                    ? buildGoogleMapsAddressUrl(value)
                    : undefined,
              });
            }}
            placeholder="Calle, altura y barrio"
            autoComplete="street-address"
            className={`h-12 w-full rounded-2xl border bg-bg pl-10 pr-3.5 text-sm font-normal text-ink placeholder:text-muted focus:outline-none ${
              error
                ? 'border-red-500 focus:border-red-500'
                : 'border-border focus:border-accent'
            }`}
          />
        </div>
        {error && (
          <span className="mt-1 block text-[11px] font-medium text-red-600 dark:text-red-400">
            {error}
          </span>
        )}
      </label>

      {/* Botones grandes: GPS + Mapa */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleUseGps}
          disabled={locating}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-border bg-elevated px-3 text-xs font-semibold text-ink transition hover:border-olive hover:bg-olive-soft disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="h-4 w-4 animate-spin text-olive" />
          ) : (
            <Crosshair className="h-4 w-4 text-olive" />
          )}
          {locating ? 'Ubicando...' : 'Mi ubicación'}
        </button>

        <button
          type="button"
          onClick={() => setShowMap((v) => !v)}
          className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold transition ${
            showMap
              ? 'border-accent bg-accent-soft text-accent'
              : 'border-border bg-surface text-ink hover:bg-elevated'
          }`}
        >
          <MapIcon className="h-4 w-4" />
          {showMap ? 'Ocultar mapa' : 'Elegir en mapa'}
        </button>
      </div>

      {geoError && (
        <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-[11px] font-medium text-amber-800 dark:text-amber-300">
          {geoError}
        </p>
      )}

      {/* Estado del pin fijado */}
      {hasPin && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-olive/30 bg-olive-soft px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-olive">
            <MapPin className="h-3.5 w-3.5" />
            Ubicación fijada en Google Maps
          </span>
          <div className="flex items-center gap-2">
            {resolvedMapsUrl && (
              <a
                href={resolvedMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-ink underline-offset-2 hover:underline"
              >
                Ver pin
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <button
              type="button"
              onClick={handleClearPin}
              aria-label="Quitar pin"
              className="rounded-full p-0.5 text-muted hover:bg-surface hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Panel del mapa */}
      {showMap && (
        <div className="animate-fade-up overflow-hidden rounded-2xl border border-border bg-elevated">
          {sdk ? (
            <>
              <div ref={mapContainerRef} className="h-56 w-full" />
              <p className="px-3 py-2 text-[11px] text-muted">
                Tocá el mapa o arrastrá el marcador hasta la puerta de entrega.
              </p>
            </>
          ) : (
            <>
              <iframe
                title="Vista previa en Google Maps"
                src={embedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-52 w-full border-0"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-3 py-2 text-[11px]">
                <span className="text-muted">
                  Usá <strong>Mi ubicación</strong> o escribí tu calle arriba.
                </span>
                {resolvedMapsUrl && (
                  <a
                    href={resolvedMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                  >
                    Abrir en Google Maps
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              {process.env.NODE_ENV === 'development' && !apiKey && (
                <p className="border-t border-border/60 bg-surface/60 px-3 py-1.5 text-[10px] text-muted">
                  DEV: agregá <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> en{' '}
                  <code>.env.local</code> para habilitar pin arrastrable y
                  autocompletado de Places.
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* Referencia opcional */}
      <input
        type="text"
        value={reference}
        onChange={(e) => onChange({ direccionReferencia: e.target.value })}
        placeholder="Piso / depto / timbre / referencia (opcional)"
        className="h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
      />
    </div>
  );
}
