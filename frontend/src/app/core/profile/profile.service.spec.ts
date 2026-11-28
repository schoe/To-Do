import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { NAME_PROMPT_SKIPPED_KEY, ProfileService } from './profile.service';

describe('ProfileService', () => {
  let service: ProfileService;
  let http: HttpTestingController;

  function create(): void {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProfileService);
    http = TestBed.inject(HttpTestingController);
    TestBed.tick();
  }

  /** Lets the resource pick up a flushed response. */
  function settle(): Promise<void> {
    return TestBed.inject(ApplicationRef).whenStable();
  }

  async function respond(name: string | null): Promise<void> {
    const req = http.expectOne('/api/profile');
    expect(req.request.method).toBe('GET');
    req.flush({ name, updatedAt: name ? '2026-11-28T10:00:00Z' : null });
    await settle();
  }

  function saveAs(name: string): void {
    service.save({ name }).subscribe();
    const req = http.expectOne('/api/profile');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ name });
    req.flush({ name, updatedAt: '2026-11-28T10:00:00Z' });
  }

  beforeEach(() => localStorage.removeItem(NAME_PROMPT_SKIPPED_KEY));
  afterEach(() => {
    http.verify();
    localStorage.removeItem(NAME_PROMPT_SKIPPED_KEY);
  });

  it('shows an empty greeting while loading and does not ask yet', async () => {
    create();

    expect(service.greeting()).toBe('');
    expect(service.dialogOpen()).toBe(false);
    await respond('Jack');
  });

  it('greets by the saved name, without a trailing comma, and does not ask', async () => {
    create();
    await respond('Jack');

    expect(service.name()).toBe('Jack');
    expect(service.greeting()).toBe('Hello, Jack');
    expect(service.dialogOpen()).toBe(false);
  });

  it('greets by the first name only', async () => {
    create();
    await respond('  Jane   Mary Doe ');

    expect(service.firstName()).toBe('Jane');
    expect(service.greeting()).toBe('Hello, Jane');
    expect(service.name()).toBe('  Jane   Mary Doe ');
  });

  it('asks on the first visit when no name is saved', async () => {
    create();
    await respond(null);

    expect(service.greeting()).toBe('Hello there');
    expect(service.dialogOpen()).toBe(true);
    expect(service.editing()).toBe(false);
  });

  it('remembers "Not now" so it only asks once', async () => {
    create();
    await respond(null);

    service.dismiss();

    expect(service.dialogOpen()).toBe(false);
    expect(service.greeting()).toBe('Hello there');
    expect(localStorage.getItem(NAME_PROMPT_SKIPPED_KEY)).toBe('true');
  });

  it('does not ask again on a later visit after "Not now"', async () => {
    localStorage.setItem(NAME_PROMPT_SKIPPED_KEY, 'true');
    create();
    await respond(null);

    expect(service.dialogOpen()).toBe(false);
    expect(service.greeting()).toBe('Hello there');
  });

  it('does not ask when the profile cannot be loaded', async () => {
    create();
    http.expectOne('/api/profile').flush('down', { status: 500, statusText: 'Server Error' });
    await settle();

    expect(service.dialogOpen()).toBe(false);
    expect(service.greeting()).toBe('Hello there');
  });

  it('opens for editing and closes on save with the new greeting', async () => {
    create();
    await respond('Jack');

    service.edit();
    expect(service.dialogOpen()).toBe(true);
    expect(service.editing()).toBe(true);

    saveAs('Jill');

    expect(service.greeting()).toBe('Hello, Jill');
    expect(service.dialogOpen()).toBe(false);
  });

  it('closes on cancel while editing and keeps the name', async () => {
    create();
    await respond('Jack');
    service.edit();

    service.dismiss();

    expect(service.dialogOpen()).toBe(false);
    expect(service.greeting()).toBe('Hello, Jack');
    expect(localStorage.getItem(NAME_PROMPT_SKIPPED_KEY)).toBeNull();
  });

  it('can still set a name with the edit button after "Not now"', async () => {
    create();
    await respond(null);
    service.dismiss();

    service.edit();
    expect(service.dialogOpen()).toBe(true);
    saveAs('Jane Doe');

    expect(service.greeting()).toBe('Hello, Jane');
    expect(service.dialogOpen()).toBe(false);
  });
});
