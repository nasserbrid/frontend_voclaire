import { useState } from 'react'

interface TrialTranscriptProps {
  text: string
}

// Transcription faite avec la démo de la landing avant l'inscription ou la connexion par email.
// Affichée une seule fois : le texte n'existe qu'en mémoire et n'est pas dans le compte.
export default function TrialTranscript({ text }: TrialTranscriptProps) {
  const [copied, setCopied] = useState(false)

  function onCopy() {
    if (navigator.clipboard) navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div style={{ marginBottom: '32px', background: 'linear-gradient(180deg,#0b1020,#080b16)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '16px', padding: '18px 22px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '10px' }}>
        <h2 style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '18px', color: '#fff', margin: 0 }}>
          Votre transcription d'essai
        </h2>
        <button
          type="button"
          onClick={onCopy}
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#6ee7b7', padding: '6px 12px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer', fontFamily: "'Manrope', sans-serif" }}
        >
          {copied ? 'Copié ✓' : 'Copier'}
        </button>
      </div>
      <div style={{ background: '#05070f', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px', padding: '14px 16px', fontSize: '15px', lineHeight: 1.7, color: '#d1d5db', fontWeight: 500, whiteSpace: 'pre-wrap' }}>
        {text}
      </div>
      <p style={{ fontSize: '13px', color: '#9ca3af', margin: '10px 0 0' }}>
        Elle n'est pas enregistrée dans votre compte.
      </p>
    </div>
  )
}
