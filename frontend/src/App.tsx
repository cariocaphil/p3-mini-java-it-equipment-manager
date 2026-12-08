import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, borrowEquipment, returnEquipment } from './api';
import { AppHeader } from './components/AppHeader';
import type { BorrowField } from './components/BorrowFields';
import { BorrowForm } from './components/BorrowForm';
import { EquipmentTable } from './components/EquipmentTable';
import { StatusBanner, type Banner } from './components/StatusBanner';
import { errorKey, loadLang, saveLang, t, type Lang, type MessageKey } from './i18n';
import type { Borrower } from './types';
import { useEquipment } from './useEquipment';

function statusOf(error: unknown): number {
  return error instanceof ApiError ? error.status : -1;
}

/** Owns the application state and the API mutations; the components only render it. */
export function App() {
  const [lang, setLang] = useState<Lang>(loadLang);
  const { equipment, loading, loadFailed, refresh } = useEquipment();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // While any borrow/return request is in flight, every mutation control is disabled.
  const [pending, setPending] = useState(false);
  const [returningId, setReturningId] = useState<number | null>(null);
  // Synchronous guard: a fast double click can fire before the disabled state is rendered.
  const inFlight = useRef(false);
  const [banner, setBanner] = useState<Banner | null>(null);

  const tr = (key: MessageKey) => t(lang, key);

  /** Reloads the list and drops the selection if that item no longer exists or is no longer available. */
  const reload = useCallback(async () => {
    const items = await refresh();
    if (items) {
      setSelectedId((id) => (items.some((e) => e.id === id && e.available) ? id : null));
    }
  }, [refresh]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  function toggleLang() {
    const next: Lang = lang === 'fr' ? 'en' : 'fr';
    setLang(next);
    saveLang(next);
  }

  function selectForBorrow(id: number) {
    setSelectedId(id);
    setBanner(null);
  }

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
      setBanner({ kind: 'success', key: 'borrowSuccess' });
      await reload();
      return [];
    } catch (error) {
      await handleMutationError(error);
      if (error instanceof ApiError && error.status === 400) {
        return error.fieldErrors
          .map(({ field }) => field)
          .filter((field): field is BorrowField => field === 'firstName' || field === 'lastName');
      }
      return [];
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
      setBanner({ kind: 'success', key: 'returnSuccess' });
      await reload();
    } catch (error) {
      await handleMutationError(error);
    } finally {
      inFlight.current = false;
      setPending(false);
      setReturningId(null);
    }
  }

  const selected = equipment.find((e) => e.id === selectedId) ?? null;

  return (
    <main>
      <AppHeader lang={lang} tr={tr} onToggleLang={toggleLang} />
      <StatusBanner banner={banner} tr={tr} />
      <EquipmentTable
        lang={lang}
        tr={tr}
        equipment={equipment}
        loading={loading}
        loadFailed={loadFailed}
        selectedId={selectedId}
        pending={pending}
        returningId={returningId}
        onRetry={() => void reload()}
        onBorrow={selectForBorrow}
        onReturn={(id) => void giveBack(id)}
      />
      <BorrowForm tr={tr} selected={selected} pending={pending} onSubmit={borrow} onCancel={() => setSelectedId(null)} />
    </main>
  );
}
