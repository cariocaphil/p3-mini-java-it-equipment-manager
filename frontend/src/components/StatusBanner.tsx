import type { MessageKey } from '../i18n';

export type Banner = { kind: 'success' | 'error'; key: MessageKey };

interface Props {
  banner: Banner | null;
  tr: (key: MessageKey) => string;
}

export function StatusBanner({ banner, tr }: Props) {
  if (!banner) return null;
  return (
    <p className={`banner ${banner.kind}`} role={banner.kind === 'error' ? 'alert' : 'status'}>
      {tr(banner.key)}
    </p>
  );
}
