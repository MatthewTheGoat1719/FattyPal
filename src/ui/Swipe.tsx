import { useRef, type ReactNode, type TouchEvent } from 'react'
import { swipeDirection } from '../domain/gestures'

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

  return (
    <div
      className={className}
      onTouchStart={(e: TouchEvent) => {
        e.stopPropagation()
        const { clientX: x, clientY: y } = e.touches[0]
        const typing = (e.target as Element).closest('input, textarea, select')
        // De randen zijn van iOS (terugvegen).
        const edge = x < 24 || x > window.innerWidth - 24
        start.current = e.touches.length > 1 || typing || edge ? undefined : { x, y }
      }}
      onTouchEnd={(e: TouchEvent) => {
        e.stopPropagation()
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
