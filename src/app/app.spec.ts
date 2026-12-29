import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './app';

describe('App shell', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders the brand header with ES/CA/EN selector, router outlet and fixed 4-item bottom nav', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('app-brand-header')).toBeTruthy();
    expect(el.querySelector('router-outlet')).toBeTruthy();
    const nav = el.querySelector('app-bottom-nav nav');
    expect(nav).toBeTruthy();
    expect(nav?.className).toContain('fixed');
    expect(nav?.className).toContain('bottom-0');

    const labels = Array.from(nav?.querySelectorAll('a') ?? []).map((a) =>
      (a.textContent ?? '').trim().replace(/\s+/g, ' ')
    );
    expect(labels).toEqual(['Inicio', 'Presupuesto', 'Mis mudanzas', 'Ayuda']);

    const languageButtons = Array.from(
      el.querySelectorAll<HTMLButtonElement>('app-brand-header [role="group"] button')
    );
    expect(languageButtons).toHaveLength(3);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('does not render the top step progress bar', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const header = fixture.nativeElement.querySelector('app-brand-header') as HTMLElement;

    expect(header.querySelector('[role="progressbar"]')).toBeNull();
    expect(header.textContent).not.toContain('1/4');
    expect(header.textContent).not.toContain('Dónde y cuándo');
  });
});
