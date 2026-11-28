import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { OpenPickerOnClickDirective } from './open-picker-on-click.directive';

@Component({
  imports: [OpenPickerOnClickDirective],
  template: `
    <input id="date" type="date" appOpenPickerOnClick />
    <input id="disabled" type="date" disabled appOpenPickerOnClick />
  `,
})
class Host {}

describe('OpenPickerOnClickDirective', () => {
  function setup(): HTMLElement {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('opens the picker when the field is clicked', () => {
    const input = setup().querySelector<HTMLInputElement>('#date')!;
    input.showPicker = vi.fn();

    input.click();

    expect(input.showPicker).toHaveBeenCalledTimes(1);
  });

  it('does nothing for a disabled field', () => {
    const input = setup().querySelector<HTMLInputElement>('#disabled')!;
    input.showPicker = vi.fn();

    input.dispatchEvent(new MouseEvent('click'));

    expect(input.showPicker).not.toHaveBeenCalled();
  });

  it('ignores a browser that refuses to open the picker', () => {
    const input = setup().querySelector<HTMLInputElement>('#date')!;
    input.showPicker = vi.fn(() => {
      throw new DOMException('not allowed', 'NotAllowedError');
    });

    expect(() => input.click()).not.toThrow();
  });
});
