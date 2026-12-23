import { useRef, useState, type ReactNode, type TouchEvent } from 'react'
import { deletesRow, rowOffset } from '../domain/gestures'

/** Regel die je naar links kunt vegen om hem te wissen. */
export function SwipeRow({ onDelete, children }: { onDelete: () => void; children: ReactNode }) {
  const start = useRef<{ x: number; y: number }>(undefined)
  const dragged = useRef(false)
  const [offset, setOffset] = useState(0)

  return (
    <li
      className={offset ? 'swiperow dragging' : 'swiperow'}
      onTouchStart={(e: TouchEvent) => {
        const { clientX: x, clientY: y } = e.touches[0]
        dragged.current = false
        // De rechterrand is van iOS.
        start.current = e.touches.length > 1 || x > window.innerWidth - 24 ? undefined : { x, y }
      }}
      onTouchMove={(e: TouchEvent) => {
        if (!start.current) return
        const next = rowOffset(e.touches[0].clientX - start.current.x, e.touches[0].clientY - start.current.y, dragged.current)
        if (next < 0) dragged.current = true
        // De dag kantelt niet mee.
        if (dragged.current) e.stopPropagation()
        setOffset(next)
      }}
      onTouchEnd={(e: TouchEvent) => {
        start.current = undefined
        setOffset(0)
        if (!dragged.current) return
        // Niet ook nog van dag wisselen.
        e.stopPropagation()
        if (deletesRow(offset)) onDelete()
      }}
      onTouchCancel={() => {
        start.current = undefined
        setOffset(0)
      }}
      // Na vegen niet ook openen.
      onClickCapture={(e) => {
        if (!dragged.current) return
        e.stopPropagation()
        e.preventDefault()
        dragged.current = false
      }}
    >
      <span className="swipeback" aria-hidden="true">
        {deletesRow(offset) ? 'Loslaten om te wissen' : 'Wissen'}
      </span>
      <div className="swipefront" style={offset ? { transform: `translateX(${offset}px)` } : undefined}>
        {children}
      </div>
    </li>
  )
}
