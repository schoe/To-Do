import { HttpErrorResponse } from '@angular/common/http';

import { errorMessage, fieldErrors } from './api-error';

describe('api-error helpers', () => {
  const validation = new HttpErrorResponse({
    status: 400,
    error: {
      timestamp: '2026-11-27T10:00:00Z',
      status: 400,
      error: 'Bad Request',
      message: 'Validation failed',
      fieldErrors: [
        { field: 'title', message: 'must not be blank' },
        { field: 'dueTime', message: 'dueTime is only allowed when dueDate is set' },
      ],
    },
  });

  it('uses the server message when the body has the API error shape', () => {
    expect(errorMessage(validation)).toBe('Validation failed');
  });

  it('explains when the server cannot be reached', () => {
    expect(errorMessage(new HttpErrorResponse({ status: 0 }))).toContain('Cannot reach the server');
  });

  it('falls back to the status code for unknown bodies', () => {
    expect(errorMessage(new HttpErrorResponse({ status: 502, error: '<html>' }))).toBe('Request failed (502).');
  });

  it('handles non-HTTP errors', () => {
    expect(errorMessage(new Error('boom'))).toBe('Something went wrong.');
  });

  it('maps field errors by field name', () => {
    expect(fieldErrors(validation)).toEqual({
      title: 'must not be blank',
      dueTime: 'dueTime is only allowed when dueDate is set',
    });
  });

  it('returns no field errors for other errors', () => {
    expect(fieldErrors(new HttpErrorResponse({ status: 404 }))).toEqual({});
  });
});
