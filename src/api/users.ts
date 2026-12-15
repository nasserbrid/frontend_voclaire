import type { UsageOut } from '../types'
import type { OnboardingQuestionKey } from '../utils/analytics'

const BASE_URL = import.meta.env.VITE_BACKEND_VOCLAIRE_URL as string

export async function getUsage(): Promise<UsageOut> {
  const res = await fetch(`${BASE_URL}/users/me/usage`, { credentials: 'include' })
  if (!res.ok) throw new Error(`Erreur ${res.status}`)
  return res.json() as Promise<UsageOut>
}

// Réponse à une question facultative de l'onboarding, enregistrée en code (ex. « reunions_clients »)
export async function saveOnboardingAnswer(question: OnboardingQuestionKey, reponse: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/users/me/onboarding`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, reponse }),
  })
  if (!res.ok) throw new Error(`Erreur ${res.status}`)
}
