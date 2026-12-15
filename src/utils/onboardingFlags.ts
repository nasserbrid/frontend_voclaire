// Progression de l'onboarding, gardée dans localStorage par utilisateur.
// Uniquement des booléens : jamais de texte de transcription ni de réponse aux questions.

export interface OnboardingFlags {
  summaryDone: boolean // un Résumé a réussi au moins une fois
  docxDone: boolean // un document Word a été téléchargé
  stepsHidden: boolean // liste « Premiers pas » masquée
  usageAsked: boolean // question « usage » répondue ou passée
  metierAsked: boolean // question « métier » répondue ou passée
}

const DEFAULT_FLAGS: OnboardingFlags = {
  summaryDone: false,
  docxDone: false,
  stepsHidden: false,
  usageAsked: false,
  metierAsked: false,
}

function storageKey(userId: string): string {
  return `vc:onboarding:${userId}`
}

export function loadOnboardingFlags(userId: string): OnboardingFlags {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    if (!raw) return { ...DEFAULT_FLAGS }
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return { ...DEFAULT_FLAGS }
    const record = parsed as Record<string, unknown>
    const flags = { ...DEFAULT_FLAGS }
    for (const key of Object.keys(DEFAULT_FLAGS) as Array<keyof OnboardingFlags>) {
      flags[key] = record[key] === true
    }
    return flags
  } catch {
    return { ...DEFAULT_FLAGS }
  }
}

export function saveOnboardingFlags(userId: string, flags: OnboardingFlags): void {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(flags))
  } catch {
    // localStorage indisponible (mode privé) : la progression n'est pas gardée, sans gravité
  }
}
