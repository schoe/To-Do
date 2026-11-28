import { WritableSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { ProfileService } from '../profile.service';
import { GreetingButtonComponent } from './greeting-button.component';

describe('GreetingButtonComponent', () => {
  let greeting: WritableSignal<string>;
  let edit: ReturnType<typeof vi.fn<() => void>>;

  async function create(): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      imports: [GreetingButtonComponent],
      providers: [{ provide: ProfileService, useValue: { greeting, edit } }],
    });
    const fixture = TestBed.createComponent(GreetingButtonComponent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    greeting = signal('Hello, Jane');
    edit = vi.fn();
  });

  it('shows the greeting and is named for screen readers', async () => {
    const el = await create();
    const button = el.querySelector('button')!;

    expect(el.querySelector('.greeting-btn__text')?.textContent).toBe('Hello, Jane');
    expect(button.textContent?.replace(/\s+/g, ' ').trim()).toBe('Hello, Jane, edit your name');
  });

  it('opens the name popup when the name or the pencil is clicked', async () => {
    const el = await create();

    (el.querySelector('.greeting-btn__text') as HTMLElement).click();
    (el.querySelector('svg') as unknown as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(edit).toHaveBeenCalledTimes(2);
  });

  it('renders nothing while the name is loading', async () => {
    greeting.set('');
    const el = await create();

    expect(el.querySelector('button')).toBeNull();
  });
});
