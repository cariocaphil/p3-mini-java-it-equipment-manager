import { describe, expect, it } from 'vitest';
import { errorKey, messages } from './i18n';

function flatten(node: object, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[path] = value;
    else Object.assign(out, flatten(value, path));
  }
  return out;
}

describe('i18n', () => {
  it('defines the same keys in French and English', () => {
    expect(Object.keys(flatten(messages.en)).sort()).toEqual(Object.keys(flatten(messages.fr)).sort());
  });

  it('has no empty translation', () => {
    for (const dictionary of Object.values(messages)) {
      for (const value of Object.values(flatten(dictionary))) {
        expect(value.trim()).not.toBe('');
      }
    }
  });

  it('maps API statuses to error messages', () => {
    expect(errorKey(0)).toBe('errors.network');
    expect(errorKey(400)).toBe('errors.validation');
    expect(errorKey(404)).toBe('errors.notFound');
    expect(errorKey(409)).toBe('errors.conflict');
    expect(errorKey(500)).toBe('errors.unknown');
  });
});
