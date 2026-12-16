import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

// Environ 6 lignes de texte de 15 px (interligne 1,625).
const COLLAPSED_HEIGHT_PX = 150
// Hauteur de la barre de navigation collante, pour remonter juste en dessous.
const STICKY_HEADER_OFFSET_PX = 96
const FADE_MASK = 'linear-gradient(to bottom, #000 55%, transparent)'

interface CollapsibleTextProps {
  children: ReactNode
  expandLabel: string
  // Élément à remettre à l'écran quand on replie (la carte entière).
  scrollTargetId?: string
}

// Replie un bloc long à environ 6 lignes. Le texte reste dans le DOM.
// Le bouton n'apparaît que si le contenu dépasse.
export default function CollapsibleText({ children, expandLabel, scrollTargetId }: CollapsibleTextProps) {
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)
  const contentId = useId()

  useEffect(() => {
    const content = contentRef.current
    if (!content) return
    const measure = () => setOverflows(content.scrollHeight > COLLAPSED_HEIGHT_PX + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  function toggle() {
    if (!expanded) {
      setExpanded(true)
      return
    }
    setExpanded(false)
    const target = scrollTargetId ? document.getElementById(scrollTargetId) : contentRef.current
    if (!target) return
    const top = target.getBoundingClientRect().top
    if (top < STICKY_HEADER_OFFSET_PX) {
      window.scrollBy({ top: top - STICKY_HEADER_OFFSET_PX })
    }
  }

  const collapsed = overflows && !expanded

  return (
    <div>
      <div
        id={contentId}
        style={{
          maxHeight: collapsed ? `${COLLAPSED_HEIGHT_PX}px` : undefined,
          overflow: collapsed ? 'hidden' : undefined,
          maskImage: collapsed ? FADE_MASK : undefined,
          WebkitMaskImage: collapsed ? FADE_MASK : undefined,
        }}
      >
        <div ref={contentRef}>{children}</div>
      </div>
      {overflows && (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={expanded}
          aria-controls={contentId}
          style={{ marginTop: '8px', padding: 0, background: 'transparent', border: 'none', color: '#34d399', fontSize: '13px', fontWeight: 600, fontFamily: "'Manrope', sans-serif", cursor: 'pointer' }}
        >
          {expanded ? 'Réduire' : expandLabel}
        </button>
      )}
    </div>
  )
}
