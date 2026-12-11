import { AppHeader } from './components/AppHeader';
import { BorrowForm } from './components/BorrowForm';
import { EquipmentTable } from './components/EquipmentTable';
import { ReturnConfirm } from './components/ReturnConfirm';
import { StatusBanner } from './components/StatusBanner';
import { useEquipment } from './hooks/useEquipment';
import { useEquipmentActions } from './hooks/useEquipmentActions';

/** Composes the page: state lives in the hooks, rendering in the components. */
export function App() {
  const { equipment, loading, loadFailed, refresh } = useEquipment();
  const actions = useEquipmentActions(refresh);
  const selected = equipment.find((e) => e.id === actions.selectedId) ?? null;
  const returning = equipment.find((e) => e.id === actions.returnCandidateId) ?? null;

  return (
    <main>
      <AppHeader />
      <StatusBanner banner={actions.banner} />
      <EquipmentTable
        equipment={equipment}
        loading={loading}
        loadFailed={loadFailed}
        selectedId={actions.selectedId ?? actions.returnCandidateId}
        pending={actions.pending}
        returningId={actions.returningId}
        onRetry={() => void actions.reload()}
        onBorrow={actions.select}
        onReturn={actions.requestReturn}
      />
      {returning ? (
        <ReturnConfirm
          item={returning}
          pending={actions.pending}
          onConfirm={() => void actions.giveBack(returning.id)}
          onCancel={actions.cancelReturn}
        />
      ) : (
        <BorrowForm selected={selected} pending={actions.pending} onSubmit={actions.borrow} onCancel={actions.cancel} />
      )}
    </main>
  );
}
