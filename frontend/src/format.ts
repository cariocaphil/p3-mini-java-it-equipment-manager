import type { Lang } from './i18n';

/** Formats an ISO date (YYYY-MM-DD) for display, or an em dash when absent. */
export function formatDate(iso: string | null, lang: Lang): string {
  if (!iso) return '—';
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB');
}
