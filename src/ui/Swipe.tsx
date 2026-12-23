import { useRef, type ReactNode, type TouchEvent } from 'react'
import { swipeDirection, tiltFor } from '../domain/gestures'

/** Roept onStep aan bij een horizontale veeg. */
export function Swipe({
  onStep,
  className,
  children,
}: {
  onStep: (step: -1 | 1) => void
  className?: string
  children: ReactNode
}) {
  const start = useRef<{ x: number; y: number }>(undefined)
  const last = useRef({ x: 0, at: 0 })
  const box = useRef<HTMLDivElement>(null)
  const level = () => {
    box.current?.classList.remove('tilting')
    box.current?.style.removeProperty('--tilt')
  }

  return (
    <div
      ref={box}
      className={className}
      onTouchStart={(e: TouchEvent) => {
        e.stopPropagation()
        const { clientX: x, clientY: y } = e.touches[0]
        const typing = (e.target as Element).closest('input, textarea, select')
        // De randen zijn van iOS (terugvegen).
        const edge = x < 24 || x > window.innerWidth - 24
        start.current = e.touches.length > 1 || typing || edge ? undefined : { x, y }
        last.current = { x, at: e.timeStamp }
      }}
      onTouchMove={(e: TouchEvent) => {
        e.stopPropagation()
        if (!start.current) return
        const { clientX: x, clientY: y } = e.touches[0]
        const dx = x - start.current.x
        // Alleen bij duidelijk opzij vegen; bij scrollen blijft alles recht.
        if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(y - start.current.y) * 1.5) return
        const time = Math.max(1, e.timeStamp - last.current.at)
        box.current?.classList.add('tilting')
        box.current?.style.setProperty('--tilt', `${tiltFor((x - last.current.x) / time)}deg`)
        last.current = { x, at: e.timeStamp }
      }}
      onTouchCancel={() => {
        start.current = undefined
        level()
      }}
      onTouchEnd={(e: TouchEvent) => {
        e.stopPropagation()
        level()
        if (!start.current) return
        const { clientX, clientY } = e.changedTouches[0]
        const step = swipeDirection(clientX - start.current.x, clientY - start.current.y)
        start.current = undefined
        if (step) onStep(step)
      }}
    >
      {children}
    </div>
  )
}
