import DiarizedTranscript from './DiarizedTranscript'
import type { TranscriptionSegment } from '../types/transcription'

interface FirstStepsProps {
  // [première transcription, résumé obtenu, document Word téléchargé]
  steps: [boolean, boolean, boolean]
  hidden: boolean
  onHide: () => void
  // Vrai tant que l'utilisateur n'a aucune transcription : on montre un exemple statique
  showExample: boolean
}

const STEP_LABELS = [
  'Faites votre première transcription',
  'Obtenez le résumé de votre transcription',
  'Téléchargez votre transcription au format Word',
]

// Exemple statique, au format réel de l'historique (aucune donnée utilisateur)
const EXAMPLE_SEGMENTS: TranscriptionSegment[] = [
  { speaker: 'A', start: 0, end: 4, text: 'Pour la livraison, on part sur le 15 ?' },
  { speaker: 'B', start: 4, end: 9, text: 'Le 30, plutôt. Le 15, l\'équipe sera en congés.' },
  { speaker: 'A', start: 9, end: 13, text: 'D\'accord, le 30. Je préviens le client aujourd\'hui.' },
]

const CARD_STYLE = { background: 'linear-gradient(180deg,#0b1020,#080b16)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '18px 22px' } as const

function CheckIcon({ done }: { done: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: '18px', height: '18px', borderRadius: '999px', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: done ? 'none' : '1.5px solid rgba(255,255,255,0.25)', background: done ? '#10b981' : 'transparent', color: '#fff', fontSize: '11px', fontWeight: 800 }}
    >
      {done ? '✓' : ''}
    </span>
  )
}

export default function FirstSteps({ steps, hidden, onHide, showExample }: FirstStepsProps) {
  const allDone = steps.every(Boolean)
  const showSteps = !hidden && !allDone

  if (!showSteps && !showExample) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '40px' }}>
      {showSteps && (
        <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: '16px', padding: '20px 22px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
            <h2 style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '18px', color: '#fff', margin: '0 0 6px' }}>
              Votre première transcription
            </h2>
            <button
              type="button"
              onClick={onHide}
              style={{ background: 'transparent', border: 'none', color: '#6b7280', fontSize: '13px', fontWeight: 500, cursor: 'pointer', textDecoration: 'underline', padding: 0, fontFamily: "'Manrope', sans-serif", flexShrink: 0 }}
            >
              Masquer
            </button>
          </div>
          <p style={{ fontSize: '14px', color: '#9ca3af', margin: '0 0 14px', lineHeight: 1.6 }}>
            Pas de réunion en ce moment ? Ouvrez une vidéo YouTube dans un autre onglet et enregistrez-en 1 minute.
          </p>
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {STEP_LABELS.map((label, i) => (
              <li key={label} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', fontWeight: 500, color: steps[i] ? '#6b7280' : '#e5e7eb', textDecoration: steps[i] ? 'line-through' : 'none' }}>
                <CheckIcon done={steps[i]} />
                <span>{i + 1}. {label}</span>
                <span className="sr-only">{steps[i] ? ' (fait)' : ' (à faire)'}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {showExample && (
        <>
          <div style={CARD_STYLE}>
            <div style={{ fontSize: '11px', color: '#9ca3af', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '12px' }}>
              Exemple
            </div>
            <DiarizedTranscript segments={EXAMPLE_SEGMENTS} />
          </div>
          <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '10px', padding: '14px' }}>
            <div style={{ fontSize: '13px', color: '#34d399', fontWeight: 700, marginBottom: '6px' }}>
              Avec le bouton « Résumé »
            </div>
            <p style={{ fontSize: '14px', color: '#d1fae5', margin: 0, lineHeight: 1.6 }}>
              Livraison fixée au 30 (équipe en congés le 15). Le client est prévenu aujourd'hui.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
