import { formatDate } from '../format';
import type { Lang, MessageKey } from '../i18n';
import type { Equipment } from '../types';

interface Props {
  item: Equipment;
  lang: Lang;
  tr: (key: MessageKey) => string;
  selected: boolean;
  /** True while a borrow or return request is in flight: the action is disabled. */
  pending: boolean;
  returning: boolean;
  onBorrow: (id: number) => void;
  onReturn: (id: number) => void;
}

/** One equipment line: status badge, borrower, borrow date and the borrow or return action. */
export function EquipmentRow({ item, lang, tr, selected, pending, returning, onBorrow, onReturn }: Props) {
  return (
    <tr className={selected ? 'selected' : undefined}>
      <td>{item.name}</td>
      <td>{item.category}</td>
      <td>
        <span className={`badge ${item.available ? 'available' : 'borrowed'}`}>
          {tr(item.available ? 'equipment.status.available' : 'equipment.status.borrowed')}
        </span>
      </td>
      <td>{item.available ? '—' : `${item.borrowerFirstName ?? ''} ${item.borrowerLastName ?? ''}`}</td>
      <td>{item.available ? '—' : formatDate(item.borrowedAt, lang)}</td>
      <td>
        {item.available ? (
          <button type="button" onClick={() => onBorrow(item.id)} disabled={pending}>
            {tr('equipment.actions.borrow')}
          </button>
        ) : (
          <button type="button" className="secondary" onClick={() => onReturn(item.id)} disabled={pending}>
            {returning ? tr('common.pending') : tr('equipment.actions.return')}
          </button>
        )}
      </td>
    </tr>
  );
}
