import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { ConfirmService } from './core/confirm/confirm.service';
import { LayoutService } from './core/layout/layout.service';
import { SidebarComponent } from './core/layout/sidebar/sidebar.component';
import { NameDialogComponent } from './core/profile/name-dialog/name-dialog.component';
import { ProfileService } from './core/profile/profile.service';
import { ConfirmDialogComponent } from './shared/confirm-dialog/confirm-dialog.component';

/**
 * App shell: on desktop a fixed sidebar beside the routed page; otherwise just the page.
 * Shows the name popup when ProfileService asks for it (first visit, or the edit button).
 */
@Component({
  imports: [RouterOutlet, SidebarComponent, ConfirmDialogComponent, NameDialogComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly layout = inject(LayoutService);
  protected readonly confirm = inject(ConfirmService);
  protected readonly profile = inject(ProfileService);

  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  /** "Skip to content": moves focus past the sidebar without changing the URL. */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
