import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { ModalDialogDirective } from '../directives/modal-dialog.directive';

/** A small modal asking the user to confirm an action. Cancel has focus first (safer default). */
@Component({
  selector: 'app-confirm-dialog',
  imports: [ModalDialogDirective],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('OK');
  readonly danger = input(false);

  /** true = confirmed, false = cancelled (button, Escape or backdrop). */
  readonly answered = output<boolean>();
}
