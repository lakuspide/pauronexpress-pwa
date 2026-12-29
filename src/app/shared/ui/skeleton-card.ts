import { Component, input } from '@angular/core';

@Component({
  selector: 'app-skeleton-card',
  template: `
    <div
      class="animate-skeleton overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#111B2E]"
      aria-hidden="true"
    >
      @if (withMedia()) {
        <div class="aspect-[4/3] w-full bg-slate-200 dark:bg-white/10"></div>
      }
      <div class="space-y-2.5 p-4">
        <div class="h-4 w-2/3 rounded-md bg-slate-200 dark:bg-white/10"></div>
        <div class="h-3 w-full rounded-md bg-slate-100 dark:bg-white/5"></div>
        <div class="h-3 w-4/5 rounded-md bg-slate-100 dark:bg-white/5"></div>
      </div>
    </div>
  `,
})
export class SkeletonCard {
  readonly withMedia = input<boolean>(false);
}
