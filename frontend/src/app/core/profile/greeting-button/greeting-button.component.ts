import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ProfileService } from '../profile.service';

/**
 * The greeting ("Hello, Jane" or "Hello there") with a small pencil, as one button: clicking the name or the
 * pencil opens the name popup. A long name is cut off with "…" so the pencil always stays visible.
 * Takes the font of its parent, so it can sit inside the Home h1 or the sidebar.
 */
@Component({
  selector: 'app-greeting-button',
  template: `
    @if (profile.greeting(); as greeting) {
      <button type="button" class="greeting-btn" [title]="greeting + ' (edit your name)'" (click)="profile.edit()">
        <span class="greeting-btn__text">{{ greeting }}</span>
        <span class="visually-hidden">, edit your name</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16v4Z" />
          <path d="m13.5 6.5 4 4" />
        </svg>
      </button>
    }
  `,
  styles: `
    :host {
      display: flex;
      min-width: 0;
      max-width: 100%;
    }

    .greeting-btn {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      min-width: 0;
      max-width: 100%;
      /* 44px touch target without making the greeting line taller. */
      min-height: var(--touch-target);
      margin: -7px 0 -7px calc(-1 * var(--space-1));
      padding: 0 var(--space-2) 0 var(--space-1);
      border: 0;
      border-radius: var(--radius-sm);
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
      /* Same hover lift as the summary tiles. */
      transition: transform 120ms ease;
    }

    .greeting-btn:hover {
      background: var(--color-surface);
      transform: translateY(-1px);
    }

    /* Drawn inside the button so the ring doesn't cover the subtitle below. */
    .greeting-btn:focus-visible {
      outline-offset: -4px;
    }

    .greeting-btn__text {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    svg {
      flex-shrink: 0;
      width: 18px;
      height: 18px;
      fill: none;
      stroke: var(--color-text-muted);
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .greeting-btn:hover svg {
      stroke: var(--color-text);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GreetingButtonComponent {
  protected readonly profile = inject(ProfileService);
}
