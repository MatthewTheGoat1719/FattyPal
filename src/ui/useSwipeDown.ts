import { useEffect, useRef } from 'react'

function slideAway(box: HTMLElement, then: () => void) {
  box.style.transition = 'transform 0.25s var(--ease)'
  box.style.transform = 'translateY(100%)'
  setTimeout(then, 220)
}

/**
 * Venster met de vinger naar beneden slepen om het te sluiten. Met handleOnly
 * alleen aan het streepje, zodat een half ingevuld formulier niet verdwijnt.
 */
export function useSwipeDown(onClose: () => void, handleOnly = false) {
  const ref = useRef<HTMLDivElement>(null)
  const latest = useRef({ onClose, handleOnly })
  useEffect(() => {
    latest.current = { onClose, handleOnly }
  })

  useEffect(() => {
    const box = ref.current!
    let start: { x: number; y: number; time: number } | undefined
    let distance = 0
    let dragging = false

    function down(e: TouchEvent) {
      const target = e.target as Element
      const handle = target.closest('.popup-bar')
      // Scrollen en typen gaan voor.
      const scrolled = (box.querySelector('.popup-body')?.scrollTop ?? 0) > 0
      const blocked = !handle && (latest.current.handleOnly || scrolled || target.closest('input, select, textarea'))
      start = blocked || e.touches.length > 1 ? undefined : { x: e.touches[0].clientX, y: e.touches[0].clientY, time: e.timeStamp }
      dragging = false
      distance = 0
    }

    function move(e: TouchEvent) {
      if (!start) return
      const dx = e.touches[0].clientX - start.x
      const dy = e.touches[0].clientY - start.y
      if (!dragging) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
        if (dy <= 0 || Math.abs(dx) > dy) {
          start = undefined
          return
        }
        dragging = true
        box.style.transition = 'none'
      }
      e.preventDefault()
      distance = Math.max(0, dy)
      box.style.transform = `translateY(${distance}px)`
    }

    function up(e: TouchEvent) {
      if (!start || !dragging) return
      const fast = distance > 40 && distance / (e.timeStamp - start.time) > 0.5
      start = undefined
      box.style.transition = 'transform 0.25s var(--ease)'
      if (e.type === 'touchend' && (distance > 120 || fast)) {
        slideAway(box, latest.current.onClose)
      } else {
        box.style.transform = ''
      }
    }

    box.addEventListener('touchstart', down, { passive: true })
    box.addEventListener('touchmove', move, { passive: false })
    box.addEventListener('touchend', up)
    box.addEventListener('touchcancel', up)
    return () => {
      box.removeEventListener('touchstart', down)
      box.removeEventListener('touchmove', move)
      box.removeEventListener('touchend', up)
      box.removeEventListener('touchcancel', up)
    }
  }, [])

  return { ref, dismiss: () => slideAway(ref.current!, latest.current.onClose) }
}
