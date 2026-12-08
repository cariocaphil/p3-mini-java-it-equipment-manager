import { AppHeader } from './components/AppHeader';
import { BorrowForm } from './components/BorrowForm';
import { EquipmentTable } from './components/EquipmentTable';
import { StatusBanner } from './components/StatusBanner';
import { useEquipment } from './hooks/useEquipment';
import { useEquipmentActions } from './hooks/useEquipmentActions';
import { useLang } from './hooks/useLang';

/** Composes the page: state lives in the hooks, rendering in the components. */
export function App() {
  const { lang, tr, toggleLang } = useLang();
  const { equipment, loading, loadFailed, refresh } = useEquipment();
  const actions = useEquipmentActions(refresh);
  const selected = equipment.find((e) => e.id === actions.selectedId) ?? null;

  return (
    <main>
      <AppHeader lang={lang} tr={tr} onToggleLang={toggleLang} />
      <StatusBanner banner={actions.banner} tr={tr} />
      <EquipmentTable
        lang={lang}
        tr={tr}
        equipment={equipment}
        loading={loading}
        loadFailed={loadFailed}
        selectedId={actions.selectedId}
        pending={actions.pending}
        returningId={actions.returningId}
        onRetry={() => void actions.reload()}
        onBorrow={actions.select}
        onReturn={(id) => void actions.giveBack(id)}
      />
      <BorrowForm tr={tr} selected={selected} pending={actions.pending} onSubmit={actions.borrow} onCancel={actions.cancel} />
    </main>
  );
}
