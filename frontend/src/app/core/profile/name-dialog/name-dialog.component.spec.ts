import { HttpErrorResponse } from '@angular/common/http';
import { WritableSignal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ProfileRequest, ProfileResponse } from '../profile.models';
import { ProfileService } from '../profile.service';
import { NameDialogComponent } from './name-dialog.component';

describe('NameDialogComponent', () => {
  let fixture: ComponentFixture<NameDialogComponent>;
  let el: HTMLElement;
  let profile: {
    name: WritableSignal<string | null>;
    editing: WritableSignal<boolean>;
    save: ReturnType<typeof vi.fn<(r: ProfileRequest) => Observable<ProfileResponse>>>;
    dismiss: ReturnType<typeof vi.fn<() => void>>;
  };

  async function create(): Promise<void> {
    TestBed.configureTestingModule({
      imports: [NameDialogComponent],
      providers: [{ provide: ProfileService, useValue: profile }],
    });
    fixture = TestBed.createComponent(NameDialogComponent);
    el = fixture.nativeElement;
    await fixture.whenStable();
  }

  const input = () => el.querySelector<HTMLInputElement>('#profile-name')!;
  const title = () => el.querySelector('#name-dialog-title')?.textContent?.trim();
  const secondaryButton = () => el.querySelector<HTMLButtonElement>('.btn--secondary')!;

  function setName(value: string): void {
    input().value = value;
    input().dispatchEvent(new Event('input'));
  }

  async function submit(): Promise<void> {
    el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  beforeEach(() => {
    profile = {
      name: signal(null),
      editing: signal(false),
      save: vi.fn((r: ProfileRequest) => of({ name: r.name, updatedAt: '2026-11-28T10:00:00Z' })),
      dismiss: vi.fn(),
    };
  });

  it('welcomes on the first visit with a "Jane Doe" example and "Not now"', async () => {
    await create();

    expect(title()).toBe("Welcome! What's your name?");
    expect(input().placeholder).toBe('Jane Doe');
    expect(input().value).toBe('');
    expect(secondaryButton().textContent?.trim()).toBe('Not now');
  });

  it('starts with the current name when editing, with "Cancel"', async () => {
    profile.name.set('Jack');
    profile.editing.set(true);
    await create();

    expect(title()).toBe('Edit your name');
    expect(input().value).toBe('Jack');
    expect(secondaryButton().textContent?.trim()).toBe('Cancel');
  });

  it('requires a name', async () => {
    await create();
    setName('   ');

    await submit();

    expect(profile.save).not.toHaveBeenCalled();
    expect(el.querySelector('#profile-name-error')?.textContent).toContain('Please enter your name');
  });

  it('saves the trimmed name', async () => {
    await create();
    setName('  Jane Doe ');

    await submit();

    expect(profile.save).toHaveBeenCalledWith({ name: 'Jane Doe' });
    expect(profile.dismiss).not.toHaveBeenCalled();
  });

  it('shows a server field error next to the field', async () => {
    profile.save = vi.fn(() =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { status: 400, message: 'Validation failed', fieldErrors: [{ field: 'name', message: 'too long' }] },
          }),
      ),
    );
    await create();
    setName('Jack');

    await submit();

    expect(el.querySelector('#profile-name-error')?.textContent).toContain('too long');
    expect(el.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(false);
  });

  it('shows other errors as an alert', async () => {
    profile.save = vi.fn(() => throwError(() => new HttpErrorResponse({ status: 0 })));
    await create();
    setName('Jack');

    await submit();

    expect(el.querySelector('[role=alert]')).not.toBeNull();
  });

  it('dismisses on "Not now" without saving', async () => {
    await create();

    secondaryButton().click();

    expect(profile.dismiss).toHaveBeenCalledTimes(1);
    expect(profile.save).not.toHaveBeenCalled();
  });
});
