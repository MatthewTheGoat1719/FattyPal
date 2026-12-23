import { useEffect, useRef, type ReactNode } from 'react'
import { magnet } from '../domain/gestures'

/** Knop die een beetje naar je vinger of muis toe trekt. */
export function MagneticButton({ label, className, onClick, children }: { label: string; className: string; onClick: () => void; children: ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const move = (e: PointerEvent) => {
      const button = ref.current
      if (!button) return
      const box = button.getBoundingClientRect()
      const { x, y } = magnet(e.clientX - (box.left + box.width / 2), e.clientY - (box.top + box.height / 2))
      button.style.translate = `${x}px ${y}px`
    }
    const reset = () => {
      if (ref.current) ref.current.style.translate = ''
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerup', reset)
    window.addEventListener('pointercancel', reset)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', reset)
      window.removeEventListener('pointercancel', reset)
    }
  }, [])
  return (
    <button ref={ref} className={className} aria-label={label} onClick={onClick}>
      {children}
    </button>
  )
}
