import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { LanguageService } from '../../core/i18n/language.service';
import { BrandHeader } from './brand-header';

describe('BrandHeader language flags', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    await TestBed.configureTestingModule({
      imports: [BrandHeader],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('shows three inline SVG flags without emoji or letter labels', async () => {
    const fixture = TestBed.createComponent(BrandHeader);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const group = el.querySelector('[role="group"]');
    const buttons = Array.from(group?.querySelectorAll('button') ?? []);

    expect(buttons).toHaveLength(3);
    for (const button of buttons) {
      expect(button.querySelector('svg')).toBeTruthy();
      expect(button.textContent?.trim()).toBe('');
    }
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Cambiar idioma a español',
      'Canviar idioma a català',
      'Switch language to English',
    ]);
  });

  it('keeps switching languages through the flag buttons', async () => {
    const fixture = TestBed.createComponent(BrandHeader);
    const lang = TestBed.inject(LanguageService);
    await fixture.whenStable();
    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('[role="group"] button')
    );

    (buttons[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(lang.language()).toBe('ca');

    (buttons[2] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(lang.language()).toBe('en');
  });
});
