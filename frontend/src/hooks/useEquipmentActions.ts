import { useCallback, useRef, useState } from 'react';
import { ApiError, borrowEquipment, returnEquipment } from '../api';
import type { BorrowField } from '../components/BorrowFields';
import type { Banner } from '../components/StatusBanner';
import { errorKey } from '../i18n';
import type { Borrower, Equipment } from '../types';

/** HTTP status of a failed call: 0 for a network failure, -1 for a non-API error. */
export function statusOf(error: unknown): number {
  return error instanceof ApiError ? error.status : -1;
}

/** Form fields the backend rejected in a 400 response; empty for any other error. */
export function rejectedBorrowFields(error: unknown): BorrowField[] {
  if (!(error instanceof ApiError) || error.status !== 400) return [];
  return error.fieldErrors
    .map(({ field }) => field)
    .filter((field): field is BorrowField => field === 'firstName' || field === 'lastName');
}

/**
 * Selection, borrow/return workflows and their feedback (banner, pending state).
 * The HTTP calls themselves live in api.ts; this hook orchestrates the UI state around them.
 *
 * @param refresh reloads the list from the API (from useEquipment); resolves null on failure.
 */
export function useEquipmentActions(refresh: () => Promise<Equipment[] | null>) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // While any borrow/return request is in flight, every mutation control is disabled.
  const [pending, setPending] = useState(false);
  const [returningId, setReturningId] = useState<number | null>(null);
  // Item whose return awaits the user's confirmation (no request sent yet).
  const [returnCandidateId, setReturnCandidateId] = useState<number | null>(null);
  // Synchronous guard: a fast double click can fire before the disabled state is rendered.
  const inFlight = useRef(false);
  const [banner, setBanner] = useState<Banner | null>(null);

  /** Reloads the list and drops the selection if that item no longer exists or is no longer available. */
  const reload = useCallback(async () => {
    const items = await refresh();
    if (items) {
      setSelectedId((id) => (items.some((e) => e.id === id && e.available) ? id : null));
      setReturnCandidateId((id) => (items.some((e) => e.id === id && !e.available) ? id : null));
    }
  }, [refresh]);

  const select = useCallback((id: number) => {
    setSelectedId(id);
    setReturnCandidateId(null);
    setBanner(null);
  }, []);

  const cancel = useCallback(() => setSelectedId(null), []);

  /** First step of a return: asks for confirmation instead of sending the request. */
  const requestReturn = useCallback((id: number) => {
    setReturnCandidateId(id);
    setSelectedId(null);
    setBanner(null);
  }, []);

  const cancelReturn = useCallback(() => setReturnCandidateId(null), []);

  async function handleMutationError(error: unknown) {
    const status = statusOf(error);
    setBanner({ kind: 'error', key: errorKey(status) });
    // 404/409 mean our view is stale: reload the persisted state.
    if (status === 404 || status === 409) {
      await reload();
    }
  }

  async function borrow(borrower: Borrower): Promise<BorrowField[]> {
    if (selectedId === null || inFlight.current) return [];
    inFlight.current = true;
    setPending(true);
    setBanner(null);
    try {
      await borrowEquipment(selectedId, borrower);
      setSelectedId(null);
      setBanner({ kind: 'success', key: 'borrow.success' });
      await reload();
      return [];
    } catch (error) {
      await handleMutationError(error);
      return rejectedBorrowFields(error);
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  async function giveBack(id: number) {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setReturningId(id);
    setBanner(null);
    try {
      await returnEquipment(id);
      // Close only after success; on error keep the panel so the user can retry.
      setReturnCandidateId(null);
      setBanner({ kind: 'success', key: 'equipment.returnSuccess' });
      await reload();
    } catch (error) {
      // 404/409 go through reload(), which drops the candidate if it is gone or available again.
      await handleMutationError(error);
    } finally {
      inFlight.current = false;
      setPending(false);
      setReturningId(null);
    }
  }

  return {
    selectedId, pending, returningId, returnCandidateId, banner,
    reload, select, cancel, requestReturn, cancelReturn, borrow, giveBack,
  };
}
