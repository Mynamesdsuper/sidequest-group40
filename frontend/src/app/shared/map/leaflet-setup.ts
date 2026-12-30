import * as L from 'leaflet';

// Leaflet + OpenStreetMap, set up once for every map of the app (owner P1, R02/R03). No geocoding service and no
// browser geolocation (A-22): the user picks a point by clicking.

/** Where a map opens when there is no point yet: the centre of Naples, where the demo missions are. */
export const DEFAULT_CENTER: L.LatLngExpression = [40.8518, 14.2681];
export const DEFAULT_ZOOM = 13;

export const OSM_TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

let iconsFixed = false;

/**
 * Leaflet looks for its marker images next to its CSS, which the build moves; angular.json copies them to
 * assets/leaflet, so the default icon points there.
 */
export function fixDefaultIcon(): void {
  if (iconsFixed) return;
  L.Icon.Default.mergeOptions({
    iconUrl: 'assets/leaflet/marker-icon.png',
    iconRetinaUrl: 'assets/leaflet/marker-icon-2x.png',
    shadowUrl: 'assets/leaflet/marker-shadow.png',
  });
  iconsFixed = true;
}

/** A map in `element` with the OSM tiles. The attribution is in the footer of the shell (route data showsMap). */
export function createMap(element: HTMLElement): L.Map {
  fixDefaultIcon();
  const map = L.map(element, { attributionControl: false }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
  L.tileLayer(OSM_TILES, { maxZoom: 19 }).addTo(map);
  return map;
}

export interface MapPoint {
  lat: number;
  lng: number;
}

/** Coordinates as stored by the backend: 6 decimals are about 10 cm, more than a click can choose. */
export function roundPoint(p: MapPoint): MapPoint {
  return { lat: Number(p.lat.toFixed(6)), lng: Number(p.lng.toFixed(6)) };
}
