import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ProfileRequest, ProfileResponse } from './profile.models';

/** Remembers in this browser that the user chose "Not now", so the name popup is only shown once. */
export const NAME_PROMPT_SKIPPED_KEY = 'mytodo.namePromptSkipped';

/**
 * The user's name, loaded once and shared by the greeting in the sidebar and on Home, plus the state of the
 * name popup. The name lives in the database (`/api/profile`); it is null until the user enters it.
 */
@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/profile`;

  private readonly profile = rxResource({ stream: () => this.http.get<ProfileResponse>(this.url) });
  private readonly promptSkipped = signal(readSkipped());

  /** True while the popup was opened with the edit button (rather than the first-visit prompt). */
  readonly editing = signal(false);

  /** The saved name, or null while loading, when not set, or when it couldn't be loaded. */
  readonly name = computed(() => (this.profile.hasValue() ? this.profile.value().name : null));

  /** The first word of the saved name ("Jane Doe" -> "Jane"), or null without a name. */
  readonly firstName = computed(() => this.name()?.trim().split(/\s+/)[0] || null);

  /** "Hello, Jane", or "Hello there" without a name. Empty while loading, so the name doesn't flicker in. */
  readonly greeting = computed(() => {
    if (this.profile.isLoading()) {
      return '';
    }
    const firstName = this.firstName();
    return firstName ? `Hello, ${firstName}` : 'Hello there';
  });

  /**
   * Show the popup when editing, or once on the first visit: only after the profile has loaded without a
   * name (a failed request never asks) and only if the user hasn't chosen "Not now" before.
   */
  readonly dialogOpen = computed(
    () => this.editing() || (this.profile.hasValue() && !this.profile.value().name && !this.promptSkipped()),
  );

  /** Opens the popup to change the name (the pencil button next to the greeting). */
  edit(): void {
    this.editing.set(true);
  }

  /** Closes the popup without saving. Without a saved name, the popup won't open by itself again. */
  dismiss(): void {
    this.editing.set(false);
    if (!this.name()) {
      this.promptSkipped.set(true);
      writeSkipped();
    }
  }

  save(request: ProfileRequest): Observable<ProfileResponse> {
    return this.http.put<ProfileResponse>(this.url, request).pipe(
      tap((saved) => {
        this.profile.set(saved);
        this.editing.set(false);
      }),
    );
  }
}

function readSkipped(): boolean {
  try {
    return localStorage.getItem(NAME_PROMPT_SKIPPED_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeSkipped(): void {
  try {
    localStorage.setItem(NAME_PROMPT_SKIPPED_KEY, 'true');
  } catch {
    // Storage blocked (e.g. private mode): the popup may show again next visit, which is harmless.
  }
}
