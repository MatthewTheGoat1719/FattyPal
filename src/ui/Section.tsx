import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Icon, type IconName } from './Icons'

const COLORS: Partial<Record<IconName, string>> = {
  goals: '#e5484d', weight: '#14a870', body: '#f5871f', lock: '#3a78e6', friends: '#9657ea', bell: '#e0a21b',
  save: '#1a9fb8', send: '#d8558f', info: '#5b7fb5', book: '#8a6bd1',
}

export const sectionStyle = (name: IconName) => ({ '--vivid': COLORS[name] }) as CSSProperties

/** Rond gekleurd icoon voor een onderdeel van het accountscherm. */
export function SectionIcon({ name }: { name: IconName }) {
  return (
    <span className="sectionicon" style={sectionStyle(name)}>
      <Icon name={name} />
    </span>
  )
}

/** Inklapbaar onderdeel van het accountscherm. */
export function Section({ title, hint, icon, open, children }: { title: string; icon: IconName; hint?: string; open?: boolean; children: ReactNode }) {
  // Alleen de beginstand: daarna klapt de gebruiker zelf open en dicht.
  const [initial] = useState(open ?? false)
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (initial) ref.current?.scrollIntoView({ block: 'start' })
  }, [initial])

  return (
    <details ref={ref} className="card section tinted" style={sectionStyle(icon)} open={initial}>
      <summary>
        <SectionIcon name={icon} />
        <span>
          {title}
          {hint && <small>{hint}</small>}
        </span>
      </summary>
      <div className="sectionbody">{children}</div>
    </details>
  )
}
