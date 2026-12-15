// Texte de la démo de la landing, gardé en mémoire seulement (variable de module).
// Jamais dans sessionStorage, localStorage ni un cookie : une réunion peut être confidentielle.
// Il survit à la navigation vers /register ou /login (pas de rechargement), et disparaît
// au moindre rechargement (connexion Google, F5), ce qui est voulu.

let pendingDemoTranscript: string | null = null

export function keepDemoTranscript(text: string): void {
  pendingDemoTranscript = text.trim() === '' ? null : text
}

export function peekDemoTranscript(): string | null {
  return pendingDemoTranscript
}

export function clearDemoTranscript(): void {
  pendingDemoTranscript = null
}
