import { describe, expect, it } from 'vitest';
import { errorKey, messages } from './i18n';

describe('i18n', () => {
  it('defines the same keys in French and English', () => {
    expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.fr).sort());
  });

  it('has no empty translation', () => {
    for (const dictionary of Object.values(messages)) {
      for (const value of Object.values(dictionary)) {
        expect(value.trim()).not.toBe('');
      }
    }
  });

  it('maps API statuses to error messages', () => {
    expect(errorKey(0)).toBe('errorNetwork');
    expect(errorKey(400)).toBe('errorValidation');
    expect(errorKey(404)).toBe('errorNotFound');
    expect(errorKey(409)).toBe('errorConflict');
    expect(errorKey(500)).toBe('errorUnknown');
  });
});
