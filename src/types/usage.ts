// GET /users/me/usage : quota du mois de l'utilisateur connecté.
// En Pro, les limites et les secondes utilisées valent null.
export interface UsageOut {
  plan: 'free' | 'pro'
  files_seconds_used: number | null
  files_seconds_limit: number | null
  recordings_seconds_used: number | null
  recordings_seconds_limit: number | null
  llm_used: number
  llm_limit: number | null
  resets_at: string
}
