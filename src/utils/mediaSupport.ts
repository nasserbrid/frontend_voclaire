// Vrai si le navigateur sait partager un onglet ou un écran (absent sur téléphone).
// Détection par capacité, pas par le user-agent.
export function canRecordMeeting(): boolean {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getDisplayMedia)
}

export function getDictaphoneUnsupportedReason(): string | null {
  if (!canRecordMeeting()) {
    return "Cette fonctionnalité nécessite un ordinateur (Chrome ou Edge). Elle n'est pas disponible sur mobile."
  }

  const ua = navigator.userAgent
  const isFirefox = /firefox/i.test(ua)
  const isSafari = /^((?!chrome|android).)*safari/i.test(ua)

  if (isFirefox) {
    return "Firefox ne supporte pas le partage de l'audio d'un onglet. Utilisez Chrome ou Edge pour enregistrer une réunion."
  }
  if (isSafari) {
    return "Safari ne supporte pas la capture audio d'onglet. Utilisez Chrome ou Edge pour enregistrer une réunion."
  }

  return null
}
