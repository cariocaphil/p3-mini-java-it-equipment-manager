import { useCallback, useEffect, useState } from 'react';
import { ApiError, listEquipment } from '../api';
import type { MessageKey } from '../i18n';
import type { Equipment } from '../types';

/** Loads the equipment list on mount and exposes a refresh to reload the persisted state. */
export function useEquipment() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState<MessageKey | null>(null);

  const refresh = useCallback(async (): Promise<Equipment[] | null> => {
    setLoading(true);
    try {
      const items = await listEquipment();
      setEquipment(items);
      setLoadFailed(null);
      return items;
    } catch (error) {
      setLoadFailed(error instanceof ApiError && error.status === 0 ? 'errors.network' : 'equipment.loadError');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { equipment, loading, loadFailed, refresh };
}
