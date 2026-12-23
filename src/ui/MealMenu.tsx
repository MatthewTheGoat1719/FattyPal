import { useEffect, useRef, useState } from 'react'
import { MEALS, type Meal } from '../domain/log'
import { Icon } from './Icons'

/** Keuzelijst die uit de knop zelf groeit. */
export function MealMenu({ meal, onMeal }: { meal: Meal; onMeal: (meal: Meal) => void }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    box.current?.querySelector<HTMLElement>("[aria-checked='true']")?.focus({ preventScroll: true })
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  const close = () => {
    setOpen(false)
    button.current?.focus({ preventScroll: true })
  }

  return (
    <div
      ref={box}
      className="mealmenu"
      onKeyDown={(e) => {
        if (!open) return
        if (e.key === 'Escape') {
          e.stopPropagation()
          close()
        }
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
        e.preventDefault()
        const items = [...box.current!.querySelectorAll<HTMLElement>("[role='menuitemradio']")]
        const at = items.indexOf(document.activeElement as HTMLElement)
        items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus()
      }}
    >
      <button ref={button} type="button" className={`mealbutton ${meal}`} aria-haspopup="menu" aria-expanded={open} aria-label={`Voegt toe aan ${MEALS[meal]}`} onClick={() => setOpen(!open)}>
        <Icon name={meal} />
        {MEALS[meal]}
        <span className="chevron" aria-hidden="true">
          ›
        </span>
      </button>
      {open && (
        <div className="menu" role="menu">
          {(Object.keys(MEALS) as Meal[]).map((key) => (
            <button
              key={key}
              type="button"
              role="menuitemradio"
              aria-checked={key === meal}
              className={key}
              onClick={() => {
                onMeal(key)
                close()
              }}
            >
              <Icon name={key} />
              {MEALS[key]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
