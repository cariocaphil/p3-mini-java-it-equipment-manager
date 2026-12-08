import { useState, type FormEvent } from 'react';
import type { MessageKey } from '../i18n';
import type { Borrower, Equipment } from '../types';

export type BorrowField = keyof Borrower;

interface Props {
  tr: (key: MessageKey) => string;
  /** The equipment chosen in the table, or null when nothing is selected. */
  selected: Equipment | null;
  pending: boolean;
  /** Sends the borrow request. Resolves with the fields the backend rejected (empty otherwise). */
  onSubmit: (borrower: Borrower) => Promise<BorrowField[]>;
  onCancel: () => void;
}

export function BorrowForm({ tr, selected, pending, onSubmit, onCancel }: Props) {
  return (
    <section>
      <h2>{tr('borrowTitle')}</h2>
      {!selected ? (
        <p className="muted">{tr('borrowHint')}</p>
      ) : (
        // Keyed by equipment: choosing another item starts with an empty form.
        <BorrowFields key={selected.id} tr={tr} selected={selected} pending={pending} onSubmit={onSubmit} onCancel={onCancel} />
      )}
    </section>
  );
}

interface FieldsProps extends Omit<Props, 'selected'> {
  selected: Equipment;
}

function BorrowFields({ tr, selected, pending, onSubmit, onCancel }: FieldsProps) {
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
        {tr('selectedEquipment')} : <strong>{selected.name}</strong>
      </p>
      <label>
        {tr('firstName')}
        <input
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          aria-invalid={!!invalid.firstName}
          disabled={pending}
          required
        />
        {invalid.firstName && <span className="field-error">{tr('required')}</span>}
      </label>
      <label>
        {tr('lastName')}
        <input
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          aria-invalid={!!invalid.lastName}
          disabled={pending}
          required
        />
        {invalid.lastName && <span className="field-error">{tr('required')}</span>}
      </label>
      <div className="form-actions">
        <button type="submit" disabled={pending}>
          {pending ? tr('pending') : tr('submitBorrow')}
        </button>
        <button type="button" className="secondary" onClick={onCancel} disabled={pending}>
          {tr('cancel')}
        </button>
      </div>
    </form>
  );
}
