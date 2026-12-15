// Textes de l'offre partagés par la landing page et la page Tarifs.
// La FAQ est aussi recopiée dans le JSON-LD FAQPage de index.html : garder les deux identiques.

export const FREE_FEATURES: string[] = [
  'Réunions enregistrées : 4 h par mois, 2 h maximum par réunion',
  'Fichiers audio : 4 h par mois, 2 h maximum par fichier',
  '10 résumés ou corrections par mois',
  'Export Word',
]

export const PRO_FEATURES: string[] = [
  'Réunions enregistrées : sans limite mensuelle, 3 h maximum par réunion',
  'Fichiers audio : sans limite',
  'Résumés et corrections sans limite',
  'Compte rendu structuré en Word, PDF ou PowerPoint',
]

export const PRO_MONTHLY_PRICE = '9,99 €'
export const PRO_ANNUAL_MONTHLY_PRICE = '7,99 €'
export const PRO_ANNUAL_TOTAL = '95,88 €'

export interface FaqItem {
  question: string
  answer: string
  // Lien facultatif affiché à la fin de la réponse
  link?: { label: string; to: string }
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Les participants savent-ils que j\'enregistre ?',
    answer: "Aucun robot n'apparaît dans l'appel. Prévenez-les quand même : c'est souvent une obligation.",
  },
  {
    question: '« Le son n\'a pas été partagé » : que faire ?',
    answer: "Une fenêtre seule ne transmet pas le son. Recommencez avec l'onglet ou l'écran entier.",
  },
  {
    question: 'Où sont traitées mes données ?',
    answer: 'La transcription est faite sur nos serveurs en France. Supprimer un enregistrement efface l\'audio. Détail des prestataires :',
    link: { label: 'politique de confidentialité', to: '/politique-de-confidentialite' },
  },
  {
    question: 'Que se passe-t-il à la durée maximale ?',
    answer: "L'enregistrement s'arrête seul et rien n'est perdu. Cliquez ensuite sur « Transcrire maintenant ».",
  },
  {
    question: 'Combien de temps pour obtenir le texte ?',
    answer: "Comptez environ la durée de la réunion. Le texte apparaît dans votre espace dès qu'il est prêt.",
  },
]
