// Textes et messages d'erreur du dictaphone (espace de travail + démo de la landing).
// Règle : on n'affiche jamais le message technique du navigateur à l'utilisateur.

// Aide affichée au-dessus du bouton « Démarrer l'enregistrement » (démo de la landing et espace de travail).
// On ne cite pas le libellé exact de la case à cocher : il change selon la version de Chrome/Edge.
export const RECORDING_INTRO = 'Sur ordinateur, avec Chrome ou Edge :'

export const RECORDING_STEPS: string[] = [
  "Cliquez sur « Démarrer l'enregistrement ».",
  "Choisissez l'onglet de la réunion (ou l'écran entier pour une application), son activé.",
  'Cliquez sur « Partager ».',
]

// Partage validé mais sans piste audio (son non activé dans la fenêtre de partage).
export const NO_AUDIO_SHARED_MESSAGE =
  "Le son n'a pas été partagé. Recommencez et activez le son avant de cliquer sur Partager."

// Arrêt automatique à la durée maximale (jamais après un clic sur « Arrêter »).
// limitLabel vient des constantes de durée existantes, par exemple « 2 h » ou « 10 min ».
export function getLimitReachedMessage(limitLabel: string): string {
  return `Durée maximale atteinte (${limitLabel}). Votre enregistrement est conservé : cliquez sur « Transcrire maintenant ».`
}

// Arrêt automatique parce que le temps d'enregistrement du mois est atteint (Free)
export const MONTH_LIMIT_REACHED_MESSAGE =
  "Temps d'enregistrement du mois atteint. Votre enregistrement est conservé : cliquez sur « Transcrire maintenant »."

// cancelled   : l'utilisateur a fermé ou annulé la fenêtre de partage → message neutre, pas d'erreur
// unsupported : navigateur incapable de capturer l'audio
// other       : tout le reste → message générique, l'erreur technique part dans la console et Sentry
export type RecordingStartErrorKind = 'cancelled' | 'unsupported' | 'other'

export interface RecordingStartError {
  kind: RecordingStartErrorKind
  message: string
}

function getErrorName(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'name' in err && typeof err.name === 'string') {
    return err.name
  }
  return ''
}

export function getRecordingStartError(err: unknown): RecordingStartError {
  const name = getErrorName(err)

  // Chrome/Edge renvoient NotAllowedError (« Permission denied by user ») quand on annule,
  // d'autres navigateurs renvoient AbortError.
  if (name === 'NotAllowedError' || name === 'AbortError') {
    return {
      kind: 'cancelled',
      message: 'Enregistrement annulé. Vous pouvez recommencer quand vous voulez.',
    }
  }

  const displayMediaMissing =
    typeof navigator === 'undefined' || !navigator.mediaDevices?.getDisplayMedia
  if (name === 'NotSupportedError' || displayMediaMissing) {
    return {
      kind: 'unsupported',
      message: "L'enregistrement fonctionne avec Chrome ou Edge sur ordinateur.",
    }
  }

  return {
    kind: 'other',
    message: "L'enregistrement n'a pas pu démarrer. Réessayez.",
  }
}
