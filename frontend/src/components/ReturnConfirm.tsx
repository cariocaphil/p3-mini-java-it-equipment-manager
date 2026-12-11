import { useEffect, useRef } from 'react';
import { useLang } from '../LangContext';
import type { Equipment } from '../types';

interface Props {
  item: Equipment;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks the user to confirm a return before any request is sent. Escape cancels. */
export function ReturnConfirm({ item, pending, onConfirm, onCancel }: Props) {
  const { tr } = useLang();
  const heading = useRef<HTMLHeadingElement>(null);

  // Move focus to the panel when it opens so keyboard and screen-reader users land on it.
  useEffect(() => {
    heading.current?.focus();
  }, [item.id]);

  return (
    <section
      aria-labelledby="return-confirm-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !pending) onCancel();
      }}
    >
      <h2 id="return-confirm-title" ref={heading} tabIndex={-1}>
        {tr('equipment.returnConfirm.title')}
      </h2>
      <div className="borrow-form">
        <p>
          {tr('equipment.returnConfirm.selected')} : <strong>{item.name}</strong>
        </p>
        <p className="muted">{tr('equipment.returnConfirm.hint')}</p>
        <div className="form-actions">
          <button type="button" onClick={onConfirm} disabled={pending}>
            {pending ? tr('common.pending') : tr('equipment.returnConfirm.confirm')}
          </button>
          <button type="button" className="secondary" onClick={onCancel} disabled={pending}>
            {tr('common.cancel')}
          </button>
        </div>
      </div>
    </section>
  );
}
