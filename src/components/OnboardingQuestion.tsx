import { trackOnboardingAnswer } from '../utils/analytics'
import type { OnboardingQuestionKey } from '../utils/analytics'

interface OnboardingQuestionProps {
  usageAsked: boolean
  metierAsked: boolean
  // Appelé après une réponse ou « Passer » : seul ce fait est gardé (booléen)
  onDone: (question: OnboardingQuestionKey) => void
}

interface Question {
  key: OnboardingQuestionKey
  label: string
  options: string[]
}

const QUESTIONS: Question[] = [
  {
    key: 'usage',
    label: 'Pour quoi utilisez-vous voclaire ?',
    options: ['Réunions clients', "Réunions d'équipe", 'Entretiens', 'Cours ou conférences', 'Autre'],
  },
  {
    key: 'metier',
    label: 'Votre métier ?',
    options: ['Consultant ou freelance', 'Médico-social', 'Commercial', 'Manager', 'Autre'],
  },
]

const OPTION_STYLE = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.12)', color: '#e5e7eb', borderRadius: '999px', padding: '6px 12px', fontSize: '13px', fontWeight: 500, cursor: 'pointer', fontFamily: "'Manrope', sans-serif" } as const

// Une question facultative à la fois, affichée pendant l'attente d'une transcription.
export default function OnboardingQuestion({ usageAsked, metierAsked, onDone }: OnboardingQuestionProps) {
  const question = QUESTIONS.find((q) => (q.key === 'usage' ? !usageAsked : !metierAsked))
  if (!question) return null

  function answer(reponse: string) {
    if (!question) return
    trackOnboardingAnswer(question.key, reponse)
    onDone(question.key)
  }

  return (
    <div style={{ marginTop: '14px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '14px' }}>
      <p style={{ fontSize: '14px', color: '#e5e7eb', fontWeight: 600, margin: '0 0 10px' }}>{question.label}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {question.options.map((option) => (
          <button key={option} type="button" onClick={() => answer(option)} style={OPTION_STYLE}>
            {option}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onDone(question.key)}
          style={{ background: 'transparent', border: 'none', color: '#6b7280', fontSize: '13px', fontWeight: 500, cursor: 'pointer', textDecoration: 'underline', padding: '6px 4px', fontFamily: "'Manrope', sans-serif" }}
        >
          Passer
        </button>
      </div>
    </div>
  )
}
