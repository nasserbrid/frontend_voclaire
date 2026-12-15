import { Link } from 'react-router-dom'
import { FAQ_ITEMS } from '../content/offer'

// Liste de questions fréquentes, toujours affichée (pas de toggle) pour que les robots la lisent.
export default function FaqList() {
  return (
    <dl>
      {FAQ_ITEMS.map((item, i) => (
        <div key={item.question} style={{ padding: '22px 0', borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.06)' }}>
          <dt style={{ fontSize: '16px', fontWeight: 700, color: '#fff', margin: '0 0 8px' }}>{item.question}</dt>
          <dd style={{ fontSize: '15px', color: '#9ca3af', margin: 0, lineHeight: 1.6 }}>
            {item.answer}
            {item.link && (
              <>
                {' '}
                <Link to={item.link.to} style={{ color: '#6ee7b7' }}>{item.link.label}</Link>.
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
