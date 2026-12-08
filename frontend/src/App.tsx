import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError, borrowEquipment, listEquipment, returnEquipment } from './api';
import { errorKey, loadLang, saveLang, t, type Lang, type MessageKey } from './i18n';
import type { Equipment } from './types';

type Banner = { kind: 'success' | 'error'; key: MessageKey };
type BorrowField = 'firstName' | 'lastName';

function formatDate(iso: string | null, lang: Lang): string {
  if (!iso) return '—';
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB');
}

function statusOf(error: unknown): number {
  return error instanceof ApiError ? error.status : -1;
}

export function App() {
  const [lang, setLang] = useState<Lang>(loadLang);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState<MessageKey | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<BorrowField, true>>>({});
  // While any borrow/return request is in flight, every mutation control is disabled.
  const [pending, setPending] = useState(false);
  const [returningId, setReturningId] = useState<number | null>(null);
  // Synchronous guard: a fast double click can fire before the disabled state is rendered.
  const inFlight = useRef(false);
  const [banner, setBanner] = useState<Banner | null>(null);

  const tr = (key: MessageKey) => t(lang, key);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const items = await listEquipment();
      setEquipment(items);
      setLoadFailed(null);
      // Drop the selection if the item no longer exists or is no longer available.
      setSelectedId((id) => (items.some((e) => e.id === id && e.available) ? id : null));
    } catch (error) {
      setLoadFailed(statusOf(error) === 0 ? 'errorNetwork' : 'loadError');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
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
    setFirstName('');
    setLastName('');
    setFieldErrors({});
    setBanner(null);
  }

  function cancelBorrow() {
    setSelectedId(null);
    setFieldErrors({});
  }

  async function handleMutationError(error: unknown) {
    const status = statusOf(error);
    setBanner({ kind: 'error', key: errorKey(status) });
    // 404/409 mean our view is stale: reload the persisted state.
    if (status === 404 || status === 409) {
      await refresh();
    }
  }

  async function submitBorrow(event: FormEvent) {
    event.preventDefault();
    if (selectedId === null || inFlight.current) return;

    const errors: Partial<Record<BorrowField, true>> = {};
    if (!firstName.trim()) errors.firstName = true;
    if (!lastName.trim()) errors.lastName = true;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    inFlight.current = true;
    setPending(true);
    setBanner(null);
    try {
      await borrowEquipment(selectedId, { firstName: firstName.trim(), lastName: lastName.trim() });
      setSelectedId(null);
      setFirstName('');
      setLastName('');
      setBanner({ kind: 'success', key: 'borrowSuccess' });
      await refresh();
    } catch (error) {
      if (error instanceof ApiError && error.status === 400 && error.fieldErrors.length > 0) {
        const serverErrors: Partial<Record<BorrowField, true>> = {};
        for (const { field } of error.fieldErrors) {
          if (field === 'firstName' || field === 'lastName') serverErrors[field] = true;
        }
        setFieldErrors(serverErrors);
      }
      await handleMutationError(error);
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
      await refresh();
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
      <header className="app-header">
        <div>
          <h1>EquipIT</h1>
          <p className="subtitle">{tr('subtitle')}</p>
        </div>
        <button type="button" className="secondary" onClick={toggleLang} lang={lang === 'fr' ? 'en' : 'fr'}>
          {tr('switchLanguage')}
        </button>
      </header>

      {banner && (
        <p className={`banner ${banner.kind}`} role={banner.kind === 'error' ? 'alert' : 'status'}>
          {tr(banner.key)}
        </p>
      )}

      <section>
        <h2>{tr('equipmentTitle')}</h2>
        {loading && equipment.length === 0 && !loadFailed && <p className="muted">{tr('loading')}</p>}
        {loadFailed && (
          <div className="banner error" role="alert">
            <span>{tr(loadFailed)}</span>{' '}
            <button type="button" className="secondary" onClick={() => void refresh()} disabled={loading}>
              {tr('retry')}
            </button>
          </div>
        )}
        {!loading && !loadFailed && equipment.length === 0 && <p className="muted">{tr('empty')}</p>}
        {equipment.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>{tr('colName')}</th>
                <th>{tr('colCategory')}</th>
                <th>{tr('colStatus')}</th>
                <th>{tr('colBorrower')}</th>
                <th>{tr('colBorrowedAt')}</th>
                <th>{tr('colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {equipment.map((item) => (
                <tr key={item.id} className={item.id === selectedId ? 'selected' : undefined}>
                  <td>{item.name}</td>
                  <td>{item.category}</td>
                  <td>
                    <span className={`badge ${item.available ? 'available' : 'borrowed'}`}>
                      {tr(item.available ? 'statusAvailable' : 'statusBorrowed')}
                    </span>
                  </td>
                  <td>{item.available ? '—' : `${item.borrowerFirstName ?? ''} ${item.borrowerLastName ?? ''}`}</td>
                  <td>{item.available ? '—' : formatDate(item.borrowedAt, lang)}</td>
                  <td>
                    {item.available ? (
                      <button type="button" onClick={() => selectForBorrow(item.id)} disabled={pending}>
                        {tr('actionBorrow')}
                      </button>
                    ) : (
                      <button type="button" className="secondary" onClick={() => void giveBack(item.id)} disabled={pending}>
                        {returningId === item.id ? tr('pending') : tr('actionReturn')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2>{tr('borrowTitle')}</h2>
        {!selected ? (
          <p className="muted">{tr('borrowHint')}</p>
        ) : (
          <form onSubmit={(e) => void submitBorrow(e)} noValidate className="borrow-form">
            <p>
              {tr('selectedEquipment')} : <strong>{selected.name}</strong>
            </p>
            <label>
              {tr('firstName')}
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                aria-invalid={!!fieldErrors.firstName}
                disabled={pending}
                required
              />
              {fieldErrors.firstName && <span className="field-error">{tr('required')}</span>}
            </label>
            <label>
              {tr('lastName')}
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                aria-invalid={!!fieldErrors.lastName}
                disabled={pending}
                required
              />
              {fieldErrors.lastName && <span className="field-error">{tr('required')}</span>}
            </label>
            <div className="form-actions">
              <button type="submit" disabled={pending}>
                {pending ? tr('pending') : tr('submitBorrow')}
              </button>
              <button type="button" className="secondary" onClick={cancelBorrow} disabled={pending}>
                {tr('cancel')}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
