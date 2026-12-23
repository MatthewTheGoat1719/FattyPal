import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'

/** Rij keuzes waarbij het gekozen vlak naar de nieuwe keuze glijdt. */
export function Glide({ as: Tag = 'div', className = '', children }: { as?: 'div' | 'nav'; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)

  const place = () => {
    const box = ref.current
    if (!box) return
    const active = box.querySelector<HTMLElement>("[aria-pressed='true'], [aria-current]")
    box.classList.toggle('none', !active)
    if (!active) return
    box.style.setProperty('--gx', `${active.offsetLeft}px`)
    box.style.setProperty('--gy', `${active.offsetTop}px`)
    box.style.setProperty('--gw', `${active.offsetWidth}px`)
    box.style.setProperty('--gh', `${active.offsetHeight}px`)
  }
  // Na elke wijziging: de keuze staat in de knoppen zelf.
  useLayoutEffect(place)
  useEffect(() => {
    const box = ref.current!
    const observer = new ResizeObserver(place)
    observer.observe(box)
    // Pas na de eerste plaatsing laten bewegen.
    const frame = requestAnimationFrame(() => box.classList.add('ready'))
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <Tag ref={ref as never} className={`glide ${className}`}>
      <i className="glidepill" aria-hidden="true" />
      {children}
    </Tag>
  )
}
