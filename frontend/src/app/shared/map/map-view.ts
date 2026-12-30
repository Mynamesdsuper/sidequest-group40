import {
  Component,
  ElementRef,
  afterNextRender,
  effect,
  input,
  viewChild,
  type OnDestroy,
} from '@angular/core';
import * as L from 'leaflet';
import { createMap, type MapPoint } from './leaflet-setup';

export interface MapMarker extends MapPoint {
  label: string;
  /** Rounded position of a secret mission (A-07): drawn as an area, not as an exact pin. */
  approximate?: boolean;
}

/** About the precision of two decimals of a degree (A-07): the circle covers the area, not the spot. */
const APPROXIMATE_RADIUS_M = 600;

/** Read-only map with markers (mission detail in R02, explore in R03). It fits every marker in view. */
@Component({
  selector: 'app-map-view',
  template: `<div
    #map
    class="map"
    data-testid="map-view"
    role="img"
    [attr.aria-label]="description()"
  ></div>`,
  styles: `
    .map {
      height: 16rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md, 0.5rem);
    }
  `,
})
export class MapView implements OnDestroy {
  readonly markers = input<MapMarker[]>([]);

  private readonly element = viewChild.required<ElementRef<HTMLElement>>('map');
  private map: L.Map | null = null;
  private layer: L.LayerGroup | null = null;

  constructor() {
    afterNextRender(() => {
      this.map = createMap(this.element().nativeElement);
      this.layer = L.layerGroup().addTo(this.map);
      this.draw(this.markers());
    });
    effect(() => this.draw(this.markers()));
  }

  /** The map is an image for screen readers: the page also writes the place name as text. */
  protected description(): string {
    const list = this.markers();
    return list.length ? `Map with ${list.map((m) => m.label).join(', ')}` : 'Map';
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  private draw(markers: MapMarker[]): void {
    if (!this.map || !this.layer) return;
    this.layer.clearLayers();
    for (const m of markers) {
      const shape = m.approximate
        ? L.circle(m, { radius: APPROXIMATE_RADIUS_M, className: 'approximate-area' })
        : L.marker(m, { keyboard: false, title: m.label });
      shape.bindTooltip(m.label).addTo(this.layer);
    }
    if (markers.length === 1) this.map.setView(markers[0], 15);
    else if (markers.length > 1)
      this.map.fitBounds(L.latLngBounds(markers.map((m) => [m.lat, m.lng])), { padding: [24, 24] });
  }
}
