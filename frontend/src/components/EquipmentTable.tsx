import { formatDate } from '../format';
import type { Lang, MessageKey } from '../i18n';
import type { Equipment } from '../types';

interface Props {
  lang: Lang;
  tr: (key: MessageKey) => string;
  equipment: Equipment[];
  loading: boolean;
  loadFailed: MessageKey | null;
  selectedId: number | null;
  /** True while a borrow or return request is in flight: every action is disabled. */
  pending: boolean;
  returningId: number | null;
  onRetry: () => void;
  onBorrow: (id: number) => void;
  onReturn: (id: number) => void;
}

/** Equipment section: loading, error (with retry) and empty states, then the table. */
export function EquipmentTable({
  lang, tr, equipment, loading, loadFailed, selectedId, pending, returningId, onRetry, onBorrow, onReturn,
}: Props) {
  return (
    <section>
      <h2>{tr('equipmentTitle')}</h2>
      {loading && equipment.length === 0 && !loadFailed && <p className="muted">{tr('loading')}</p>}
      {loadFailed && (
        <div className="banner error" role="alert">
          <span>{tr(loadFailed)}</span>{' '}
          <button type="button" className="secondary" onClick={onRetry} disabled={loading}>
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
              <EquipmentRow
                key={item.id}
                item={item}
                lang={lang}
                tr={tr}
                selected={item.id === selectedId}
                pending={pending}
                returning={item.id === returningId}
                onBorrow={onBorrow}
                onReturn={onReturn}
              />
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

interface RowProps {
  item: Equipment;
  lang: Lang;
  tr: (key: MessageKey) => string;
  selected: boolean;
  pending: boolean;
  returning: boolean;
  onBorrow: (id: number) => void;
  onReturn: (id: number) => void;
}

function EquipmentRow({ item, lang, tr, selected, pending, returning, onBorrow, onReturn }: RowProps) {
  return (
    <tr className={selected ? 'selected' : undefined}>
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
          <button type="button" onClick={() => onBorrow(item.id)} disabled={pending}>
            {tr('actionBorrow')}
          </button>
        ) : (
          <button type="button" className="secondary" onClick={() => onReturn(item.id)} disabled={pending}>
            {returning ? tr('pending') : tr('actionReturn')}
          </button>
        )}
      </td>
    </tr>
  );
}
