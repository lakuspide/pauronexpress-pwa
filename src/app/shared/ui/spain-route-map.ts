import { Component, computed, inject, input } from '@angular/core';
import type { RoutePlace } from '../../core/domain/trip.models';
import { LanguageService } from '../../core/i18n/language.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-spain-route-map',
  template: `
    <svg
      class="h-full w-full select-none transition-colors duration-300 ease-out"
      viewBox="0 0 390 320"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      [attr.aria-label]="ariaLabel()"
    >
      <!-- Sea -->
      <rect width="390" height="320" [attr.fill]="colors().sea" />

      <!-- Nautical Grid -->
      <g [attr.stroke]="colors().grid" stroke-width="0.75">
        <line x1="0" y1="80" x2="390" y2="80" />
        <line x1="0" y1="160" x2="390" y2="160" />
        <line x1="0" y1="240" x2="390" y2="240" />
        <line x1="130" y1="0" x2="130" y2="320" />
        <line x1="260" y1="0" x2="260" y2="320" />
      </g>

      <!-- Iberian Peninsula -->
      <path
        d="M58 64 L198 58 L286 92 L292 126 L262 172 L248 228 L192 268 L112 274 L74 248 L66 182 L48 118 Z"
        [attr.fill]="colors().land"
        [attr.stroke]="colors().landStroke"
        stroke-width="1.5"
        stroke-linejoin="round"
      />

      <!-- Interior Highways -->
      <g [attr.stroke]="colors().highways" stroke-width="1.5" stroke-linecap="round">
        <path d="M162 152 L272 108" />
        <path d="M162 152 L248 176" />
        <path d="M162 152 L152 256" />
        <path d="M162 152 L92 104" />
        <path d="M162 152 L168 74" />
      </g>

      <!-- Balearic Islands -->
      <path
        d="M312 162 L334 156 L342 168 L322 176 Z"
        [attr.fill]="colors().land"
        [attr.stroke]="colors().landStroke"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <path
        d="M348 150 L360 148 L362 156 L350 158 Z"
        [attr.fill]="colors().land"
        [attr.stroke]="colors().landStroke"
        stroke-width="1.2"
        stroke-linejoin="round"
      />
      <path
        d="M292 184 L304 180 L306 188 L294 190 Z"
        [attr.fill]="colors().land"
        [attr.stroke]="colors().landStroke"
        stroke-width="1.2"
        stroke-linejoin="round"
      />

      <!-- Static Reference Labels (hidden when matching an active pin so text never doubles) -->
      @if (!matchesActive('madrid')) {
        <text x="140" y="138" [attr.fill]="colors().cityMuted" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="600">
          Madrid
        </text>
      }
      @if (!matchesActive('barcelona')) {
        <text x="232" y="94" [attr.fill]="colors().cityMuted" font-family="Plus Jakarta Sans, sans-serif" font-size="10.5" font-weight="600">
          Barcelona
        </text>
      }
      @if (!matchesActive('valencia')) {
        <text x="208" y="192" [attr.fill]="colors().cityMuted" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="600">
          Valencia
        </text>
      }
      @if (!isBalearesActive()) {
        <text x="308" y="198" [attr.fill]="colors().cityMuted" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="600">
          Baleares
        </text>
      }

      <!-- Active Route Path -->
      @if (routeGeom(); as g) {
        @if (needsHubLeg()) {
          <path
            [attr.d]="g.hubRoadPath"
            [attr.stroke]="colors().routePrimary"
            stroke-width="3.5"
            stroke-linecap="round"
          />
          <path
            [attr.d]="g.hubFerryPath"
            [attr.stroke]="colors().routeFerry"
            stroke-width="3"
            stroke-linecap="round"
            stroke-dasharray="5 4"
          />
        } @else {
          <path
            [attr.d]="g.curvePath"
            [attr.stroke]="isMaritime() ? colors().routeFerry : colors().routePrimary"
            stroke-width="3.5"
            stroke-linecap="round"
            [attr.stroke-dasharray]="isMaritime() ? '5 4' : null"
          />
        }
      }

      <!-- Origin Pin -->
      @if (origin(); as o) {
        <circle [attr.cx]="o.x" [attr.cy]="o.y" r="10" [attr.fill]="colors().originPin" fill-opacity="0.18" />
        <circle
          [attr.cx]="o.x"
          [attr.cy]="o.y"
          r="5.5"
          [attr.fill]="colors().originPin"
          [attr.stroke]="colors().originRing"
          stroke-width="2"
        />
        <text
          [attr.x]="o.x"
          [attr.y]="pinLabelY(o.y, 'top')"
          text-anchor="middle"
          [attr.fill]="colors().cityStrong"
          font-family="Plus Jakarta Sans, sans-serif"
          font-size="9.5"
          font-weight="700"
        >
          {{ o.name }}
        </text>
      }

      <!-- Destination Pin -->
      @if (destination(); as d) {
        <rect
          [attr.x]="d.x - 10"
          [attr.y]="d.y - 10"
          width="20"
          height="20"
          rx="6"
          [attr.fill]="colors().destPin"
          fill-opacity="0.2"
        />
        <rect
          [attr.x]="d.x - 6"
          [attr.y]="d.y - 6"
          width="12"
          height="12"
          rx="3"
          [attr.fill]="colors().destPin"
          [attr.stroke]="colors().originRing"
          stroke-width="2"
        />
        <text
          [attr.x]="d.x"
          [attr.y]="pinLabelY(d.y, 'bottom')"
          text-anchor="middle"
          [attr.fill]="colors().destPin"
          font-family="Plus Jakarta Sans, sans-serif"
          font-size="9.5"
          font-weight="700"
        >
          {{ d.name }}
        </text>
      }

      <!-- PauronExpress Truck Pin on the route -->
      @if (routeGeom(); as g) {
        <g [attr.transform]="'translate(' + (g.truckX - 21) + ', ' + (g.truckY - 22) + ')'">
          <line x1="-14" y1="13" x2="-4" y2="13" stroke="#E61E2A" stroke-width="2.5" stroke-linecap="round" />
          <line x1="-18" y1="18" x2="-6" y2="18" stroke="#1D70B8" stroke-width="2" stroke-linecap="round" />
          <ellipse cx="21" cy="32" rx="17" ry="4.5" fill="#0B2559" fill-opacity="0.24" />
          <rect
            x="0"
            y="0"
            width="42"
            height="28"
            rx="7"
            [attr.fill]="colors().truckBg"
            [attr.stroke]="colors().truckStroke"
            stroke-width="2"
          />
          <rect x="5" y="6" width="19" height="14" rx="2" [attr.fill]="colors().truckBody" />
          <path d="M26 9 H34 L37 14 V20 H26 V9 Z" fill="#E61E2A" />
          <rect x="28" y="11" width="5" height="4" rx="1" fill="#FFFFFF" />
          <circle cx="11" cy="22" r="3" [attr.fill]="colors().truckBody" stroke="#FFFFFF" stroke-width="1.5" />
          <circle cx="32" cy="22" r="3" [attr.fill]="colors().truckBody" stroke="#FFFFFF" stroke-width="1.5" />
        </g>
      }
    </svg>
  `,
})
export class SpainRouteMap {
  private readonly theme = inject(ThemeService);
  private readonly lang = inject(LanguageService);

  readonly origin = input<RoutePlace | null>(null);
  readonly destination = input<RoutePlace | null>(null);
  readonly requiresFerry = input<boolean>(false);

  protected readonly isMaritime = computed(
    () => Boolean(this.origin() && this.destination() && this.requiresFerry())
  );

  protected readonly isBalearesActive = computed(
    () => this.origin()?.region === 'baleares' || this.destination()?.region === 'baleares'
  );

  protected readonly needsHubLeg = computed(() => {
    const o = this.origin();
    const d = this.destination();
    if (!o || !d || !this.requiresFerry()) return false;
    return o.region === 'peninsula' && !o.name.toLowerCase().includes('barcelona');
  });

  protected readonly colors = computed(() =>
    this.theme.isDark()
      ? {
          sea: '#070D1A',
          grid: '#0F1B33',
          land: '#111B2E',
          landStroke: 'rgba(255,255,255,0.14)',
          highways: '#1E2C47',
          cityMuted: '#94A3B8',
          cityStrong: '#F8FAFC',
          routePrimary: '#38BDF8',
          routeFerry: '#60A5FA',
          originPin: '#38BDF8',
          originRing: '#070D1A',
          destPin: '#FF4D58',
          truckBg: '#111B2E',
          truckStroke: '#38BDF8',
          truckBody: '#1D70B8',
        }
      : {
          sea: '#EAF1FF',
          grid: '#DCE7FA',
          land: '#F4F6F9',
          landStroke: '#CBD5E1',
          highways: '#E2E8F0',
          cityMuted: '#64748B',
          cityStrong: '#0B2559',
          routePrimary: '#1D70B8',
          routeFerry: '#1D70B8',
          originPin: '#0B2559',
          originRing: '#FFFFFF',
          destPin: '#E61E2A',
          truckBg: '#FFFFFF',
          truckStroke: '#0B2559',
          truckBody: '#0B2559',
        }
  );

  protected readonly routeGeom = computed(() => {
    const o = this.origin();
    const d = this.destination();
    if (!o || !d) return null;

    const hub = { x: 272, y: 108 };
    const midX = (o.x + d.x) / 2;
    const midY = (o.y + d.y) / 2 - (this.isMaritime() ? 18 : 22);
    const t = 0.52;
    const omt = 1 - t;
    const truckX = omt * omt * o.x + 2 * omt * t * midX + t * t * d.x;
    const truckY = omt * omt * o.y + 2 * omt * t * midY + t * t * d.y;

    return {
      curvePath: `M${o.x} ${o.y} Q${midX} ${midY} ${d.x} ${d.y}`,
      hubRoadPath: `M${o.x} ${o.y} Q${(o.x + hub.x) / 2} ${(o.y + hub.y) / 2 - 20} ${hub.x} ${hub.y}`,
      hubFerryPath: `M${hub.x} ${hub.y} Q${(hub.x + d.x) / 2 + 8} ${(hub.y + d.y) / 2 - 6} ${d.x} ${d.y}`,
      truckX,
      truckY,
    };
  });

  protected readonly ariaLabel = computed(() => {
    const o = this.origin();
    const d = this.destination();
    return o && d
      ? this.lang.tr('map.ariaRoute', { from: o.name, to: d.name })
      : this.lang.tr('map.ariaCoverage');
  });

  protected matchesActive(city: string): boolean {
    const o = this.origin()?.name.toLowerCase() ?? '';
    const d = this.destination()?.name.toLowerCase() ?? '';
    return o.includes(city) || d.includes(city);
  }

  protected pinLabelY(y: number, side: 'top' | 'bottom'): number {
    return side === 'top' ? Math.max(24, y - 12) : Math.min(308, y + 18);
  }
}
