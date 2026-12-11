import type { MessageKey } from '../i18n';

import { useLang } from '../LangContext';

export type Banner = { kind: 'success' | 'error'; key: MessageKey };

interface Props {
  banner: Banner | null;
}

export function StatusBanner({ banner }: Props) {
  const { tr } = useLang();
  if (!banner) return null;
  return (
    <p className={`banner ${banner.kind}`} role={banner.kind === 'error' ? 'alert' : 'status'}>
      {tr(banner.key)}
    </p>
  );
}
