import posthog from 'posthog-js'
import type { UserOut } from '../types'

// PostHog en best-effort : une erreur d'analytics ne doit jamais casser l'interface.

// Relie le visiteur anonyme au compte. Appelé au chargement de la page (AuthContext)
// et juste après une inscription ou une connexion par email (pas de rechargement).
export function identifyUser(user: UserOut): void {
  try {
    posthog.identify(user.id, { email: user.email, plan: user.plan })
  } catch {
    // analytics indisponible
  }
}

export type OnboardingQuestionKey = 'usage' | 'metier'

// Réponse à une question facultative de l'onboarding : propriété de la personne + événement.
export function trackOnboardingAnswer(question: OnboardingQuestionKey, reponse: string): void {
  try {
    posthog.setPersonProperties({ [question]: reponse })
    posthog.capture('onboarding_question_answered', { question, reponse })
  } catch {
    // analytics indisponible
  }
}
