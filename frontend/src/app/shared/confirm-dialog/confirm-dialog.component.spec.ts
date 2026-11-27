import { TestBed } from '@angular/core/testing';

import { ConfirmService } from '../../core/confirm/confirm.service';
import { ConfirmDialogComponent } from './confirm-dialog.component';

describe('ConfirmDialogComponent', () => {
  async function render(danger: boolean) {
    const fixture = TestBed.createComponent(ConfirmDialogComponent);
    fixture.componentRef.setInput('title', 'Delete task?');
    fixture.componentRef.setInput('message', '"Read book" will be deleted.');
    fixture.componentRef.setInput('confirmLabel', 'Delete');
    fixture.componentRef.setInput('danger', danger);
    const answers: boolean[] = [];
    fixture.componentInstance.answered.subscribe((a) => answers.push(a));
    await fixture.whenStable();
    return { el: fixture.nativeElement as HTMLElement, answers };
  }

  it('shows the question as an alert dialog with Cancel focused first', async () => {
    const { el } = await render(true);

    const dialog = el.querySelector('dialog')!;
    expect(dialog.getAttribute('role')).toBe('alertdialog');
    expect(el.querySelector('#confirm-title')?.textContent).toContain('Delete task?');
    expect(el.querySelector('#confirm-message')?.textContent).toContain('Read book');
    const buttons = el.querySelectorAll('button');
    expect(buttons[0].textContent).toContain('Cancel');
    expect(buttons[0].hasAttribute('autofocus')).toBe(true);
    expect(buttons[1].classList).toContain('btn--danger');
  });

  it('answers true on confirm and false on cancel', async () => {
    const { el, answers } = await render(false);
    const [cancel, confirm] = Array.from(el.querySelectorAll('button'));

    confirm.click();
    cancel.click();

    expect(answers).toEqual([true, false]);
  });

  it('answers false when dismissed with Escape', async () => {
    const { el, answers } = await render(false);

    el.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));

    expect(answers).toEqual([false]);
  });
});

describe('ConfirmService', () => {
  it('resolves the pending question with the answer', async () => {
    const service = TestBed.inject(ConfirmService);

    const result = service.ask({ title: 'Sure?', message: 'Really?', confirmLabel: 'Yes' });
    expect(service.pending()?.title).toBe('Sure?');

    service.answer(true);
    await expect(result).resolves.toBe(true);
    expect(service.pending()).toBeNull();
  });

  it('cancels an older question when a new one is asked', async () => {
    const service = TestBed.inject(ConfirmService);

    const first = service.ask({ title: 'One', message: '', confirmLabel: 'OK' });
    service.ask({ title: 'Two', message: '', confirmLabel: 'OK' });

    await expect(first).resolves.toBe(false);
    expect(service.pending()?.title).toBe('Two');
  });
});
