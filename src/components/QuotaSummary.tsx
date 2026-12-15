interface QuotaSummaryProps {
  sentences: string[]
}

// Quota du mois (Free) : un seul endroit, sous le dictaphone et l'envoi de fichier.
export default function QuotaSummary({ sentences }: QuotaSummaryProps) {
  if (sentences.length === 0) return null
  return (
    <div style={{ marginTop: '16px', fontSize: '14px', color: '#9ca3af', fontWeight: 500, lineHeight: 1.6 }}>
      {sentences.map((sentence) => (
        <p key={sentence} style={{ margin: 0 }}>{sentence}</p>
      ))}
    </div>
  )
}
