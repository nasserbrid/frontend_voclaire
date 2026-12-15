import type { UsageOut } from '../types'

// Temps restant en secondes. Moins d'une minute compte comme épuisé (décision de Nasser).
export function remainingSeconds(used: number | null, limit: number | null): number | null {
  if (used === null || limit === null) return null
  const rest = Math.max(0, limit - used)
  return rest < 60 ? 0 : rest
}

// « 3 h 12 », « 4 h », « 45 min ». Arrondi à la minute inférieure.
export function formatQuotaDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  if (rest === 0) return `${hours} h`
  return `${hours} h ${rest.toString().padStart(2, '0')}`
}

// resets_at (UTC) lu à l'heure de Paris : « 1er janvier », « 1er février »…
export function formatResetDate(resetsAt: string): string {
  const date = new Date(resetsAt)
  const parts = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).formatToParts(date)
  const day = parts.find((p) => p.type === 'day')?.value ?? ''
  const month = parts.find((p) => p.type === 'month')?.value ?? ''
  return `${day === '1' ? '1er' : day} ${month}`
}

function formatLlmCount(count: number): string {
  return count === 1 ? '1 résumé, correction ou reformulation' : `${count} résumés, corrections ou reformulations`
}

// Phrases affichées sous le dictaphone et l'envoi de fichier (Free seulement, [] en Pro).
// Un quota épuisé sort de la phrase normale et a sa propre phrase, à la fin.
export function buildQuotaSentences(usage: UsageOut): string[] {
  if (usage.plan === 'pro') return []
  const { files_seconds_limit: filesLimit, recordings_seconds_limit: recordingsLimit, llm_limit: llmLimit } = usage
  if (filesLimit === null || recordingsLimit === null || llmLimit === null) return []

  const files = remainingSeconds(usage.files_seconds_used, filesLimit) ?? 0
  const recordings = remainingSeconds(usage.recordings_seconds_used, recordingsLimit) ?? 0
  const llm = Math.max(0, llmLimit - usage.llm_used)
  const resetDate = formatResetDate(usage.resets_at)

  const sentences: string[] = []
  const durations: string[] = []
  if (files > 0) durations.push(`${formatQuotaDuration(files)} pour vos fichiers`)
  if (recordings > 0) durations.push(`${formatQuotaDuration(recordings)} pour vos enregistrements`)
  if (durations.length > 0) sentences.push(`Ce mois-ci, il vous reste ${durations.join(' et ')}.`)
  if (llm > 0) {
    sentences.push(durations.length > 0
      ? `Il vous reste aussi ${formatLlmCount(llm)}.`
      : `Ce mois-ci, il vous reste ${formatLlmCount(llm)}.`)
  }

  if (files === 0) sentences.push(`Vous avez utilisé vos ${formatQuotaDuration(filesLimit)} de fichiers ce mois-ci. Elles reviennent le ${resetDate}.`)
  if (recordings === 0) sentences.push(`Vous avez utilisé vos ${formatQuotaDuration(recordingsLimit)} d'enregistrement ce mois-ci. Elles reviennent le ${resetDate}.`)
  if (llm === 0) sentences.push(`Vous avez utilisé vos ${llmLimit} résumés, corrections ou reformulations ce mois-ci. Ils reviennent le ${resetDate}.`)
  return sentences
}
