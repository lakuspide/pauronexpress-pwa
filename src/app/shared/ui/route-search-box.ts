import { Component, computed, inject, input, output, signal } from '@angular/core';
import type { RoutePlace } from '../../core/domain/trip.models';
import { LanguageService } from '../../core/i18n/language.service';
import { TruckAudioService } from '../../core/services/truck-audio.service';
import { isCanariasText } from '../data/catalog.data';
import { PlaceCatalogService } from '../data/place-catalog.service';

type RouteField = 'origin' | 'destination';

@Component({
  selector: 'app-route-search-box',
  template: `
    <div
      class="relative flex flex-col gap-2 rounded-[16px] border border-slate-200 bg-[#F4F6F9] p-2 transition-colors dark:border-white/10 dark:bg-[#111B2E]"
    >
      <!-- Vertical connector line -->
      <div
        class="pointer-events-none absolute bottom-7 left-6 top-7 w-0.5 bg-slate-300 dark:bg-white/15"
        aria-hidden="true"
      ></div>

      <!-- Origin -->
      <div class="relative">
        <label
          class="relative flex min-h-[44px] items-center gap-2.5 rounded-[12px] border bg-white px-3 py-2.5 transition-colors dark:bg-[#070D1A]"
          [class.border-brand-red]="isOriginInvalid()"
          [class.border-slate-200]="!isOriginInvalid()"
          [class.dark:border-white/10]="!isOriginInvalid()"
        >
          <span class="z-10 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-navy dark:bg-sky-400" aria-hidden="true"></span>
          <input
            [id]="idPrefix() + 'origin-input'"
            type="text"
            role="combobox"
            autocomplete="off"
            autocapitalize="words"
            spellcheck="false"
            enterkeyhint="search"
            [attr.aria-label]="lang.tr('search.originAria')"
            aria-autocomplete="list"
            [attr.aria-controls]="idPrefix() + 'origin-listbox'"
            [attr.aria-expanded]="originSuggestions().length > 0"
            [value]="origin()"
            (focus)="onFocus('origin')"
            (blur)="closeSoon()"
            (input)="onOriginInput($event)"
            [placeholder]="lang.tr('search.originPlaceholder')"
            class="w-full min-w-0 border-none bg-transparent p-0 text-slate-900 placeholder:text-slate-500 focus:outline-none dark:text-white dark:placeholder:text-slate-400"
          />
          @if (origin()) {
            <button
              type="button"
              (mousedown)="$event.preventDefault()"
              (click)="clearOrigin()"
              [attr.aria-label]="lang.tr('search.clearOrigin')"
              class="-my-2.5 -mr-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg leading-none text-slate-500 hover:text-brand-red dark:text-slate-400 dark:hover:text-white"
            >
              <span aria-hidden="true">×</span>
            </button>
          }
        </label>

        @if (originSuggestions().length > 0) {
          <ul
            [id]="idPrefix() + 'origin-listbox'"
            role="listbox"
            [attr.aria-label]="lang.tr('search.suggestOrigin')"
            class="absolute left-0 right-0 top-[calc(100%_+_4px)] z-30 max-h-56 overflow-y-auto overscroll-contain rounded-[12px] border border-slate-200 bg-white p-1.5 shadow-lg dark:border-white/15 dark:bg-[#070D1A]"
          >
            @for (place of originSuggestions(); track place.id) {
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected="false"
                  (mousedown)="$event.preventDefault()"
                  (click)="pickPlace('origin', place)"
                  class="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2.5 text-left text-sm font-semibold text-brand-navy hover:bg-[#FFEDEB] dark:text-white dark:hover:bg-[#3A1520]"
                >
                  <span class="truncate">{{ place.label }}</span>
                  @if (place.region === 'baleares') {
                    <span class="shrink-0 rounded-full bg-[#EAF1FF] px-2 py-0.5 text-[10px] font-bold text-brand-blue dark:bg-[#122C4A] dark:text-sky-300">
                      {{ lang.tr('search.ferry') }}
                    </span>
                  }
                </button>
              </li>
            }
          </ul>
        }
      </div>

      <!-- Destination -->
      <div class="relative">
        <label
          class="relative flex min-h-[44px] items-center gap-2.5 rounded-[12px] border bg-white px-3 py-2.5 transition-colors dark:bg-[#070D1A]"
          [class.border-brand-red]="isDestInvalid()"
          [class.border-slate-200]="!isDestInvalid()"
          [class.dark:border-white/10]="!isDestInvalid()"
        >
          <span class="z-10 h-2.5 w-2.5 shrink-0 rounded-[4px] bg-brand-red" aria-hidden="true"></span>
          <input
            [id]="idPrefix() + 'destination-input'"
            type="text"
            role="combobox"
            autocomplete="off"
            autocapitalize="words"
            spellcheck="false"
            enterkeyhint="search"
            [attr.aria-label]="lang.tr('search.destAria')"
            aria-autocomplete="list"
            [attr.aria-controls]="idPrefix() + 'destination-listbox'"
            [attr.aria-expanded]="destSuggestions().length > 0"
            [value]="destination()"
            (focus)="onFocus('destination')"
            (blur)="closeSoon()"
            (input)="onDestInput($event)"
            [placeholder]="lang.tr('search.destPlaceholder')"
            class="w-full min-w-0 border-none bg-transparent p-0 text-slate-900 placeholder:text-slate-500 focus:outline-none dark:text-white dark:placeholder:text-slate-400"
          />
          @if (destination()) {
            <button
              type="button"
              (mousedown)="$event.preventDefault()"
              (click)="clearDest()"
              [attr.aria-label]="lang.tr('search.clearDest')"
              class="-my-2.5 -mr-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg leading-none text-slate-500 hover:text-brand-red dark:text-slate-400 dark:hover:text-white"
            >
              <span aria-hidden="true">×</span>
            </button>
          }
        </label>

        @if (destSuggestions().length > 0) {
          <ul
            [id]="idPrefix() + 'destination-listbox'"
            role="listbox"
            [attr.aria-label]="lang.tr('search.suggestDest')"
            class="absolute left-0 right-0 top-[calc(100%_+_4px)] z-30 max-h-56 overflow-y-auto overscroll-contain rounded-[12px] border border-slate-200 bg-white p-1.5 shadow-lg dark:border-white/15 dark:bg-[#070D1A]"
          >
            @for (place of destSuggestions(); track place.id) {
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected="false"
                  (mousedown)="$event.preventDefault()"
                  (click)="pickPlace('destination', place)"
                  class="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2.5 text-left text-sm font-semibold text-brand-navy hover:bg-[#FFEDEB] dark:text-white dark:hover:bg-[#3A1520]"
                >
                  <span class="truncate">{{ place.label }}</span>
                  @if (place.region === 'baleares') {
                    <span class="shrink-0 rounded-full bg-[#EAF1FF] px-2 py-0.5 text-[10px] font-bold text-brand-blue dark:bg-[#122C4A] dark:text-sky-300">
                      {{ lang.tr('search.ferry') }}
                    </span>
                  }
                </button>
              </li>
            }
          </ul>
        }
      </div>
    </div>
  `,
})
export class RouteSearchBox {
  protected readonly audio = inject(TruckAudioService);
  protected readonly lang = inject(LanguageService);
  protected readonly placeCatalog = inject(PlaceCatalogService);

  readonly origin = input.required<string>();
  readonly destination = input.required<string>();
  readonly idPrefix = input<string>('');
  readonly highlightMissing = input<boolean>(false);

  readonly routeChange = output<{
    pickup: string;
    destination: string;
    originPlace?: RoutePlace | null;
    destinationPlace?: RoutePlace | null;
  }>();

  protected readonly activeField = signal<RouteField | null>(null);

  protected readonly originSuggestions = computed(() =>
    this.activeField() === 'origin' ? this.placeCatalog.search(this.origin()) : []
  );
  protected readonly destSuggestions = computed(() =>
    this.activeField() === 'destination' ? this.placeCatalog.search(this.destination()) : []
  );

  protected readonly isOriginInvalid = computed(
    () =>
      (this.highlightMissing() && !this.origin().trim()) ||
      isCanariasText(this.origin())
  );
  protected readonly isDestInvalid = computed(
    () =>
      (this.highlightMissing() && !this.destination().trim()) ||
      isCanariasText(this.destination())
  );

  protected onFocus(field: RouteField): void {
    this.activeField.set(field);
    this.audio.playClick();
    void this.placeCatalog.ensureLoaded();
  }

  protected onOriginInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.activeField.set('origin');
    void this.placeCatalog.ensureLoaded();
    this.routeChange.emit({
      pickup: value,
      destination: this.destination(),
      originPlace: null,
    });
  }

  protected onDestInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.activeField.set('destination');
    void this.placeCatalog.ensureLoaded();
    this.routeChange.emit({
      pickup: this.origin(),
      destination: value,
      destinationPlace: null,
    });
  }

  protected pickPlace(field: RouteField, place: RoutePlace): void {
    this.audio.playClick();
    if (field === 'origin') {
      this.routeChange.emit({
        pickup: place.label,
        destination: this.destination(),
        originPlace: place,
      });
    } else {
      this.routeChange.emit({
        pickup: this.origin(),
        destination: place.label,
        destinationPlace: place,
      });
    }
    this.activeField.set(null);
  }

  protected clearOrigin(): void {
    this.audio.playClick();
    this.routeChange.emit({
      pickup: '',
      destination: this.destination(),
      originPlace: null,
    });
  }

  protected clearDest(): void {
    this.audio.playClick();
    this.routeChange.emit({
      pickup: this.origin(),
      destination: '',
      destinationPlace: null,
    });
  }

  protected closeSoon(): void {
    window.setTimeout(() => this.activeField.set(null), 160);
  }
}
