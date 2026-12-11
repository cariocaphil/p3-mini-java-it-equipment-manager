import type { Lang, MessageKey } from '../i18n';
import type { Equipment } from '../types';
import { EquipmentRow } from './EquipmentRow';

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
      <h2>{tr('equipment.title')}</h2>
      {loading && equipment.length === 0 && !loadFailed && <p className="muted">{tr('equipment.loading')}</p>}
      {loadFailed && (
        <div className="banner error" role="alert">
          <span>{tr(loadFailed)}</span>{' '}
          <button type="button" className="secondary" onClick={onRetry} disabled={loading}>
            {tr('common.retry')}
          </button>
        </div>
      )}
      {!loading && !loadFailed && equipment.length === 0 && <p className="muted">{tr('equipment.empty')}</p>}
      {equipment.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>{tr('equipment.columns.name')}</th>
              <th>{tr('equipment.columns.category')}</th>
              <th>{tr('equipment.columns.status')}</th>
              <th>{tr('equipment.columns.borrower')}</th>
              <th>{tr('equipment.columns.borrowedAt')}</th>
              <th>{tr('equipment.columns.actions')}</th>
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
