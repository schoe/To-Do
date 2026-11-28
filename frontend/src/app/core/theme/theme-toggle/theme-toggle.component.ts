import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { ThemeService } from '../theme.service';

/**
 * Top-right button that switches between the light and dark theme. Shows a crescent moon in the
 * light theme (switch to dark) and a sun in the dark theme (switch to light).
 */
@Component({
  selector: 'app-theme-toggle',
  template: `
    <button type="button" class="toggle" [attr.aria-label]="label()" [title]="label()" (click)="theme.toggle()">
      @if (isDark()) {
        <svg class="sun" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path
            d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.28 5.28l1.42 1.42M17.3 17.3l1.42 1.42M5.28 18.72l1.42-1.42M17.3 6.7l1.42-1.42"
          />
        </svg>
      } @else {
        <svg class="moon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z" />
        </svg>
      }
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }

    .toggle {
      display: grid;
      place-items: center;
      width: var(--touch-target);
      height: var(--touch-target);
      padding: 0;
      border: 1px solid var(--color-border);
      border-radius: 12px;
      background: var(--color-surface);
      color: var(--color-text);
      cursor: pointer;
      transition: transform 120ms ease;
    }

    .toggle:hover {
      transform: translateY(-1px);
      background: var(--color-border);
    }

    svg {
      width: 20px;
      height: 20px;
    }

    .moon {
      fill: currentColor;
    }

    .sun {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeToggleComponent {
  protected readonly theme = inject(ThemeService);
  protected readonly isDark = computed(() => this.theme.theme() === 'dark');
  protected readonly label = computed(() => (this.isDark() ? 'Switch to light theme' : 'Switch to dark theme'));
}
