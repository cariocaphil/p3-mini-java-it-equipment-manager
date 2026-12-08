export type Lang = 'fr' | 'en';

const fr = {
  subtitle: 'Gestion des prêts de matériel informatique',
  switchLanguage: 'English',
  equipmentTitle: 'Matériel',
  colName: 'Nom',
  colCategory: 'Catégorie',
  colStatus: 'Statut',
  colBorrower: 'Emprunteur',
  colBorrowedAt: 'Emprunté le',
  colActions: 'Actions',
  statusAvailable: 'Disponible',
  statusBorrowed: 'Emprunté',
  actionBorrow: 'Emprunter',
  actionReturn: 'Rendre',
  loading: 'Chargement du matériel…',
  empty: 'Aucun matériel enregistré.',
  loadError: 'Impossible de charger le matériel.',
  retry: 'Réessayer',
  borrowTitle: 'Emprunter un matériel',
  borrowHint: 'Choisissez un matériel disponible dans le tableau.',
  selectedEquipment: 'Matériel sélectionné',
  firstName: 'Prénom',
  lastName: 'Nom',
  submitBorrow: 'Confirmer l’emprunt',
  cancel: 'Annuler',
  pending: 'Envoi…',
  required: 'Ce champ est obligatoire.',
  borrowSuccess: 'Matériel emprunté.',
  returnSuccess: 'Matériel rendu.',
  errorValidation: 'Les informations saisies sont invalides.',
  errorNotFound: 'Ce matériel n’existe plus.',
  errorConflict: 'Opération impossible : l’état du matériel a changé. La liste a été actualisée.',
  errorNetwork: 'Le serveur est injoignable.',
  errorUnknown: 'Une erreur inattendue est survenue.',
};

export type MessageKey = keyof typeof fr;

const en: Record<MessageKey, string> = {
  subtitle: 'IT equipment loan management',
  switchLanguage: 'Français',
  equipmentTitle: 'Equipment',
  colName: 'Name',
  colCategory: 'Category',
  colStatus: 'Status',
  colBorrower: 'Borrower',
  colBorrowedAt: 'Borrowed on',
  colActions: 'Actions',
  statusAvailable: 'Available',
  statusBorrowed: 'Borrowed',
  actionBorrow: 'Borrow',
  actionReturn: 'Return',
  loading: 'Loading equipment…',
  empty: 'No equipment registered.',
  loadError: 'Unable to load equipment.',
  retry: 'Retry',
  borrowTitle: 'Borrow equipment',
  borrowHint: 'Select available equipment in the table.',
  selectedEquipment: 'Selected equipment',
  firstName: 'First name',
  lastName: 'Last name',
  submitBorrow: 'Confirm borrowing',
  cancel: 'Cancel',
  pending: 'Sending…',
  required: 'This field is required.',
  borrowSuccess: 'Equipment borrowed.',
  returnSuccess: 'Equipment returned.',
  errorValidation: 'The information entered is invalid.',
  errorNotFound: 'This equipment no longer exists.',
  errorConflict: 'Operation not possible: the equipment state has changed. The list has been refreshed.',
  errorNetwork: 'The server cannot be reached.',
  errorUnknown: 'An unexpected error occurred.',
};

export const messages: Record<Lang, Record<MessageKey, string>> = { fr, en };

export function t(lang: Lang, key: MessageKey): string {
  return messages[lang][key];
}

/** Maps an HTTP status from the API (0 = network failure) to a translated message key. */
export function errorKey(status: number): MessageKey {
  switch (status) {
    case 0:
      return 'errorNetwork';
    case 400:
      return 'errorValidation';
    case 404:
      return 'errorNotFound';
    case 409:
      return 'errorConflict';
    default:
      return 'errorUnknown';
  }
}

const STORAGE_KEY = 'equipit.lang';

export function loadLang(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'fr';
  } catch {
    return 'fr';
  }
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Storage unavailable (private mode): the choice simply is not remembered.
  }
}
