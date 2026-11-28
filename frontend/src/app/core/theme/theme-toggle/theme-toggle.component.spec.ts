import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Theme, ThemeService } from '../theme.service';
import { ThemeToggleComponent } from './theme-toggle.component';

describe('ThemeToggleComponent', () => {
  it('shows a moon in light mode and a sun in dark mode, and toggles on click', async () => {
    const theme = signal<Theme>('light');
    const service = { theme, toggle: () => theme.update((t) => (t === 'dark' ? 'light' : 'dark')) };
    TestBed.configureTestingModule({
      imports: [ThemeToggleComponent],
      providers: [{ provide: ThemeService, useValue: service }],
    });
    const fixture = TestBed.createComponent(ThemeToggleComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const button = el.querySelector('button')!;

    expect(button.getAttribute('aria-label')).toBe('Switch to dark theme');
    expect(el.querySelector('svg.moon')).not.toBeNull();

    button.click();
    await fixture.whenStable();

    expect(theme()).toBe('dark');
    expect(button.getAttribute('aria-label')).toBe('Switch to light theme');
    expect(el.querySelector('svg.sun')).not.toBeNull();
    expect(el.querySelector('svg.moon')).toBeNull();
  });
});
