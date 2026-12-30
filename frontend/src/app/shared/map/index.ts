// Shared map components (owner P1): Leaflet + OpenStreetMap, no geocoding, no geolocation (A-22).
// Every route that shows one sets `data: { showsMap: true }`, so the shell adds the OpenStreetMap credit.
export { MapPicker } from './map-picker';
export { MapView, type MapMarker } from './map-view';
export { DEFAULT_CENTER, roundPoint, type MapPoint } from './leaflet-setup';
