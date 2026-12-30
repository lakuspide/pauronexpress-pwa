import { Component, computed, inject, input, output } from '@angular/core';
import { formatPropertyAccess } from '../../core/domain/property-access';
import { LIFT_MODES, type LiftMode, type PropertyAccess } from '../../core/domain/trip.models';
import { LanguageService } from '../../core/i18n/language.service';
import { TruckAudioService } from '../../core/services/truck-audio.service';

export type AccessPointKind = 'origin' | 'destination';

@Component({
  selector: 'app-access-point-editor',
  template: `
    <div
      class="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4 dark:border-white/10 dark:bg-[#070D1A]"
    >
      <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <label
          [for]="idPrefix() + '-floor-input'"
          class="inline-flex min-w-0 items-center gap-2 text-xs font-bold text-brand-navy dark:text-white"
        >
          <span
            class="h-2.5 w-2.5 shrink-0 rounded-full"
            [class.bg-brand-navy]="point() === 'origin'"
            [class.dark:bg-sky-400]="point() === 'origin'"
            [class.bg-brand-red]="point() === 'destination'"
            aria-hidden="true"
          ></span>
          <span>{{ title() }}</span>
        </label>
        <span class="text-right text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {{ displayValue() }}
        </span>
      </div>

      <div
        class="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus-within:border-brand-navy dark:border-white/10 dark:bg-[#111B2E] dark:focus-within:border-sky-400"
      >
        <input
          [id]="idPrefix() + '-floor-input'"
          type="text"
          autocomplete="off"
          enterkeyhint="done"
          [value]="value().floor"
          [placeholder]="lang.tr('access.placeholder')"
          [attr.aria-label]="lang.tr('access.floorAria', { title: title() })"
          (input)="onFloorInput($event)"
          class="w-full min-w-0 border-none bg-transparent p-0 text-slate-900 placeholder:text-slate-500 focus:outline-none dark:text-white dark:placeholder:text-slate-400"
        />
        @if (value().floor) {
          <button
            type="button"
            (click)="clearFloor()"
            [attr.aria-label]="lang.tr('access.clearAria', { title: title() })"
            class="-my-2.5 -mr-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg leading-none text-slate-500 hover:text-brand-red dark:text-slate-400 dark:hover:text-white"
          >
            <span aria-hidden="true">×</span>
          </button>
        }
      </div>

      <div
        class="flex flex-wrap gap-1.5"
        role="group"
        [attr.aria-label]="lang.tr('access.floorsGroupAria', { title: title() })"
      >
        @for (floor of floors(); track floor) {
          @let floorSelected = value().floor.trim().toLowerCase() === floor.toLowerCase();
          <button
            type="button"
            [attr.aria-pressed]="floorSelected"
            (click)="selectFloor(floor)"
            class="inline-flex min-h-[44px] items-center justify-center rounded-full border px-3 text-xs font-semibold transition active:scale-[0.97]"
            [class.border-brand-navy]="floorSelected"
            [class.bg-brand-navy]="floorSelected"
            [class.text-white]="floorSelected"
            [class.dark:border-sky-400]="floorSelected"
            [class.dark:bg-brand-blue]="floorSelected"
            [class.border-slate-300]="!floorSelected"
            [class.bg-white]="!floorSelected"
            [class.text-brand-navy]="!floorSelected"
            [class.dark:border-white/15]="!floorSelected"
            [class.dark:bg-[#111B2E]]="!floorSelected"
            [class.dark:text-slate-200]="!floorSelected"
          >
            {{ floor }}
          </button>
        }
      </div>

      <div
        class="flex flex-wrap gap-1.5"
        role="group"
        [attr.aria-label]="lang.tr('access.liftGroupAria', { title: title() })"
      >
        @for (mode of liftModes; track mode) {
          @let active = value().lift === mode;
          <button
            type="button"
            [attr.aria-pressed]="active"
            (click)="selectLift(mode)"
            class="inline-flex min-h-[44px] items-center justify-center rounded-xl border px-3 text-xs font-semibold transition active:scale-[0.98]"
            [class.border-brand-navy]="active"
            [class.bg-[#EEF0FF]]="active"
            [class.text-brand-navy]="active"
            [class.dark:border-sky-400]="active"
            [class.dark:bg-[#162744]]="active"
            [class.dark:text-sky-200]="active"
            [class.border-slate-300]="!active"
            [class.bg-white]="!active"
            [class.text-slate-700]="!active"
            [class.dark:border-white/15]="!active"
            [class.dark:bg-[#111B2E]]="!active"
            [class.dark:text-slate-300]="!active"
          >
            {{ liftLabel(mode) }}
          </button>
        }
      </div>
    </div>
  `,
})
export class AccessPointEditor {
  private readonly audio = inject(TruckAudioService);
  protected readonly lang = inject(LanguageService);

  readonly point = input.required<AccessPointKind>();
  readonly title = input.required<string>();
  readonly value = input.required<PropertyAccess>();
  readonly valueChange = output<PropertyAccess>();

  protected readonly liftModes = LIFT_MODES;
  protected readonly idPrefix = computed(() => this.point());
  protected readonly floors = computed(() =>
    this.lang
      .tr('access.floors')
      .split('|')
      .map((floor) => floor.trim())
      .filter((floor) => floor.length > 0)
  );
  protected readonly displayValue = computed(() =>
    formatPropertyAccess(
      this.value(),
      (lift) => this.liftLabel(lift),
      this.lang.tr('access.unspecified')
    )
  );

  protected liftLabel(mode: LiftMode): string {
    return this.lang.tr(`access.lift.${mode}`);
  }

  protected onFloorInput(event: Event): void {
    const floor = (event.target as HTMLInputElement).value;
    this.valueChange.emit({ ...this.value(), floor });
  }

  protected selectFloor(floor: string): void {
    this.audio.playClick();
    this.valueChange.emit({ ...this.value(), floor });
  }

  protected clearFloor(): void {
    this.audio.playClick();
    this.valueChange.emit({ ...this.value(), floor: '' });
  }

  protected selectLift(mode: LiftMode): void {
    const active = this.value().lift === mode;
    this.audio.playToggle(!active);
    this.valueChange.emit({ ...this.value(), lift: active ? null : mode });
  }
}
