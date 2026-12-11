import { useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n';
import type { Borrower, Equipment } from '../types';

export type BorrowField = keyof Borrower;

interface Props {
  tr: (key: MessageKey) => string;
  selected: Equipment;
  pending: boolean;
  /** Sends the borrow request. Resolves with the fields the backend rejected (empty otherwise). */
  onSubmit: (borrower: Borrower) => Promise<BorrowField[]>;
  onCancel: () => void;
}

/** Borrower inputs with client-side validation and the backend's rejected fields. */
export function BorrowFields({ tr, selected, pending, onSubmit, onCancel }: Props) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [invalid, setInvalid] = useState<Partial<Record<BorrowField, true>>>({});

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;

    const errors: Partial<Record<BorrowField, true>> = {};
    if (!firstName.trim()) errors.firstName = true;
    if (!lastName.trim()) errors.lastName = true;
    setInvalid(errors);
    if (Object.keys(errors).length > 0) return;

    const rejected = await onSubmit({ firstName: firstName.trim(), lastName: lastName.trim() });
    if (rejected.length > 0) {
      setInvalid(Object.fromEntries(rejected.map((field) => [field, true])));
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="borrow-form">
      <p>
        {tr('borrow.selected')} : <strong>{selected.name}</strong>
      </p>
      <label>
        {tr('borrow.firstName')}
        <input
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          aria-invalid={!!invalid.firstName}
          disabled={pending}
          required
        />
        {invalid.firstName && <span className="field-error">{tr('common.required')}</span>}
      </label>
      <label>
        {tr('borrow.lastName')}
        <input
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          aria-invalid={!!invalid.lastName}
          disabled={pending}
          required
        />
        {invalid.lastName && <span className="field-error">{tr('common.required')}</span>}
      </label>
      <div className="form-actions">
        <button type="submit" disabled={pending}>
          {pending ? tr('common.pending') : tr('borrow.submit')}
        </button>
        <button type="button" className="secondary" onClick={onCancel} disabled={pending}>
          {tr('common.cancel')}
        </button>
      </div>
    </form>
  );
}
