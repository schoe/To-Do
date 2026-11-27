import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { DataSync } from './data-sync.service';

@Component({ template: '' })
class Listener {
  reloads = 0;

  constructor() {
    inject(DataSync).onChange(() => this.reloads++);
  }
}

describe('DataSync', () => {
  it('does not run the handler on registration, only after changes', async () => {
    const fixture = TestBed.createComponent(Listener);
    await fixture.whenStable();
    expect(fixture.componentInstance.reloads).toBe(0);

    TestBed.inject(DataSync).changed();
    await fixture.whenStable();
    expect(fixture.componentInstance.reloads).toBe(1);

    TestBed.inject(DataSync).changed();
    await fixture.whenStable();
    expect(fixture.componentInstance.reloads).toBe(2);
  });
});
