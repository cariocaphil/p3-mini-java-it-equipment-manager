import type { MessageKey } from '../i18n';
import type { Borrower, Equipment } from '../types';
import { BorrowFields, type BorrowField } from './BorrowFields';

interface Props {
  tr: (key: MessageKey) => string;
  /** The equipment chosen in the table, or null when nothing is selected. */
  selected: Equipment | null;
  pending: boolean;
  /** Sends the borrow request. Resolves with the fields the backend rejected (empty otherwise). */
  onSubmit: (borrower: Borrower) => Promise<BorrowField[]>;
  onCancel: () => void;
}

/** Borrow section: a hint until an item is selected, then the borrower form. */
export function BorrowForm({ tr, selected, pending, onSubmit, onCancel }: Props) {
  return (
    <section>
      <h2>{tr('borrow.title')}</h2>
      {!selected ? (
        <p className="muted">{tr('borrow.hint')}</p>
      ) : (
        // Keyed by equipment: choosing another item starts with an empty form.
        <BorrowFields key={selected.id} tr={tr} selected={selected} pending={pending} onSubmit={onSubmit} onCancel={onCancel} />
      )}
    </section>
  );
}
