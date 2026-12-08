import { describe, expect, it } from 'vitest';
import { ApiError } from '../api';
import { rejectedBorrowFields, statusOf } from './useEquipmentActions';

describe('statusOf', () => {
  it('returns the HTTP status of an ApiError', () => {
    expect(statusOf(new ApiError(409, 'Equipment 1 is already borrowed'))).toBe(409);
    expect(statusOf(new ApiError(0))).toBe(0);
  });

  it('returns -1 for any other error', () => {
    expect(statusOf(new Error('boom'))).toBe(-1);
    expect(statusOf('boom')).toBe(-1);
  });
});

describe('rejectedBorrowFields', () => {
  it('returns the borrower fields rejected by a 400', () => {
    const error = new ApiError(400, 'Request validation failed', [
      { field: 'firstName', message: 'must not be blank' },
      { field: 'lastName', message: 'must not be blank' },
    ]);
    expect(rejectedBorrowFields(error)).toEqual(['firstName', 'lastName']);
  });

  it('ignores fields that are not part of the form', () => {
    const error = new ApiError(400, 'Request validation failed', [
      { field: 'unknown', message: 'invalid' },
      { field: 'lastName', message: 'must not be blank' },
    ]);
    expect(rejectedBorrowFields(error)).toEqual(['lastName']);
  });

  it('returns no field for non-validation errors', () => {
    expect(rejectedBorrowFields(new ApiError(409, 'conflict', [{ field: 'firstName', message: 'x' }]))).toEqual([]);
    expect(rejectedBorrowFields(new ApiError(404))).toEqual([]);
    expect(rejectedBorrowFields(new Error('boom'))).toEqual([]);
  });
});
