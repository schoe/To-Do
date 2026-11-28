import { TestBed } from '@angular/core/testing';

import { THEME_KEY, ThemeService } from './theme.service';

describe('ThemeService', () => {
  const root = document.documentElement;
  let meta: HTMLMetaElement;

  function create(): ThemeService {
    const service = TestBed.inject(ThemeService);
    TestBed.tick(); // run the effect that applies the theme
    return service;
  }

  beforeEach(() => {
    localStorage.removeItem(THEME_KEY);
    delete root.dataset['theme'];
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#ffffff';
    document.head.append(meta);
  });

  afterEach(() => {
    localStorage.removeItem(THEME_KEY);
    delete root.dataset['theme'];
    meta.remove();
  });

  it('is light by default', () => {
    const service = create();

    expect(service.theme()).toBe('light');
    expect(root.dataset['theme']).toBeUndefined();
  });

  it('switches to dark and back, remembering the choice', () => {
    const service = create();

    service.toggle();
    TestBed.tick();
    expect(service.theme()).toBe('dark');
    expect(root.dataset['theme']).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    expect(meta.content).toBe('#0a0a0a');

    service.toggle();
    TestBed.tick();
    expect(root.dataset['theme']).toBeUndefined();
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
    expect(meta.content).toBe('#ffffff');
  });

  it('starts dark when dark was chosen before', () => {
    localStorage.setItem(THEME_KEY, 'dark');

    const service = create();

    expect(service.theme()).toBe('dark');
    expect(root.dataset['theme']).toBe('dark');
  });
});
