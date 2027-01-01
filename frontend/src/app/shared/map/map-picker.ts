import {
  Component,
  ElementRef,
  afterNextRender,
  effect,
  input,
  output,
  viewChild,
  type OnDestroy,
} from '@angular/core';
import * as L from 'leaflet';
import { createMap, roundPoint, type MapPoint } from './leaflet-setup';

/**
 * Pick a point by clicking on the map (A-22). The marker follows `value`, so the form stays the single source of
 * truth: the parent sets `value`, the map emits `picked`. Keyboard users type the coordinates in the form fields
 * next to the map; the map is a convenience, not the only way.
 */
@Component({
  selector: 'app-map-picker',
  template: `<div
    #map
    class="map"
    data-testid="map-picker"
    role="application"
    [attr.aria-label]="label()"
  ></div>`,
  styles: `
    .map {
      height: 18rem;
      border: 1px solid var(--color-border-strong);
      border-radius: var(--radius-md, 0.5rem);
      cursor: crosshair;
    }
  `,
})
export class MapPicker implements OnDestroy {
  readonly value = input<MapPoint | null>(null);
  readonly label = input('Map: click to choose the place of the mission');
  readonly picked = output<MapPoint>();

  private readonly element = viewChild.required<ElementRef<HTMLElement>>('map');
  private map: L.Map | null = null;
  private marker: L.Marker | null = null;

  constructor() {
    // Leaflet needs the element in the DOM with its size: create the map after the first render, in the browser.
    afterNextRender(() => {
      this.map = createMap(this.element().nativeElement);
      // wrap(): a click on a repeated copy of the world gives a longitude beyond ±180; bring it back (review of #116).
      this.map.on('click', (e: L.LeafletMouseEvent) => this.picked.emit(roundPoint(e.latlng.wrap())));
      this.show(this.value(), true);
    });
    effect(() => this.show(this.value(), false));
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  private show(point: MapPoint | null, center: boolean): void {
    if (!this.map) return;
    if (!point) {
      this.marker?.remove();
      this.marker = null;
      return;
    }
    if (this.marker) this.marker.setLatLng(point);
    else this.marker = L.marker(point, { keyboard: false }).addTo(this.map);
    if (center) this.map.setView(point, Math.max(this.map.getZoom(), 15));
  }
}
