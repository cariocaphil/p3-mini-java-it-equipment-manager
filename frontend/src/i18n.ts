export type Lang = 'fr' | 'en';

const fr = {
  // --- General app keys ---
  app: {
    subtitle: 'Gestion des prêts de matériel informatique',
    switchLanguage: 'English',
  },
  common: {
    cancel: 'Annuler',
    retry: 'Réessayer',
    pending: 'Envoi…',
    required: 'Ce champ est obligatoire.',
  },
  errors: {
    validation: 'Les informations saisies sont invalides.',
    notFound: 'Ce matériel n’existe plus.',
    conflict: 'Opération impossible : l’état du matériel a changé. La liste a été actualisée.',
    network: 'Le serveur est injoignable.',
    unknown: 'Une erreur inattendue est survenue.',
  },

  // --- Business keys ---
  equipment: {
    title: 'Matériel',
    loading: 'Chargement du matériel…',
    empty: 'Aucun matériel enregistré.',
    loadError: 'Impossible de charger le matériel.',
    columns: {
      name: 'Nom',
      category: 'Catégorie',
      status: 'Statut',
      borrower: 'Emprunteur',
      borrowedAt: 'Emprunté le',
      actions: 'Actions',
    },
    status: {
      available: 'Disponible',
      borrowed: 'Emprunté',
    },
    actions: {
      borrow: 'Emprunter',
      return: 'Rendre',
    },
    returnSuccess: 'Matériel rendu.',
    returnConfirm: {
      title: 'Rendre un matériel',
      selected: 'Matériel à rendre',
      hint: 'Confirmez le retour de ce matériel.',
      confirm: 'Confirmer le retour',
    },
  },
  borrow: {
    title: 'Emprunter un matériel',
    hint: 'Choisissez un matériel disponible dans le tableau.',
    selected: 'Matériel sélectionné',
    firstName: 'Prénom',
    lastName: 'Nom',
    submit: 'Confirmer l’emprunt',
    success: 'Matériel emprunté.',
  },
};

type DeepStrings<T> = { [K in keyof T]: T[K] extends string ? string : DeepStrings<T[K]> };

type Paths<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Paths<T[K]>}`;
}[keyof T & string];

export type MessageKey = Paths<typeof fr>;

const en: DeepStrings<typeof fr> = {
  // --- General app keys ---
  app: {
    subtitle: 'IT equipment loan management',
    switchLanguage: 'Français',
  },
  common: {
    cancel: 'Cancel',
    retry: 'Retry',
    pending: 'Sending…',
    required: 'This field is required.',
  },
  errors: {
    validation: 'The information entered is invalid.',
    notFound: 'This equipment no longer exists.',
    conflict: 'Operation not possible: the equipment state has changed. The list has been refreshed.',
    network: 'The server cannot be reached.',
    unknown: 'An unexpected error occurred.',
  },

  // --- Business keys ---
  equipment: {
    title: 'Equipment',
    loading: 'Loading equipment…',
    empty: 'No equipment registered.',
    loadError: 'Unable to load equipment.',
    columns: {
      name: 'Name',
      category: 'Category',
      status: 'Status',
      borrower: 'Borrower',
      borrowedAt: 'Borrowed on',
      actions: 'Actions',
    },
    status: {
      available: 'Available',
      borrowed: 'Borrowed',
    },
    actions: {
      borrow: 'Borrow',
      return: 'Return',
    },
    returnSuccess: 'Equipment returned.',
    returnConfirm: {
      title: 'Return equipment',
      selected: 'Equipment to return',
      hint: 'Confirm the return of this equipment.',
      confirm: 'Confirm return',
    },
  },
  borrow: {
    title: 'Borrow equipment',
    hint: 'Select available equipment in the table.',
    selected: 'Selected equipment',
    firstName: 'First name',
    lastName: 'Last name',
    submit: 'Confirm borrowing',
    success: 'Equipment borrowed.',
  },
};

export const messages: Record<Lang, DeepStrings<typeof fr>> = { fr, en };

export function t(lang: Lang, key: MessageKey): string {
  let node: unknown = messages[lang];
  for (const part of key.split('.')) {
    node = (node as Record<string, unknown>)[part];
  }
  return node as string;
}

/** Maps an HTTP status from the API (0 = network failure) to a translated message key. */
export function errorKey(status: number): MessageKey {
  switch (status) {
    case 0:
      return 'errors.network';
    case 400:
      return 'errors.validation';
    case 404:
      return 'errors.notFound';
    case 409:
      return 'errors.conflict';
    default:
      return 'errors.unknown';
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
