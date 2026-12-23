import type { CSSProperties, ReactNode } from 'react'
import { Logo } from './Logo'

type Tone = 'today' | 'products' | 'friends' | 'account' | 'goals' | 'weight' | 'recipe' | 'food' | 'message'

/** Gekleurde kopkaart met rasterstippen: elk scherm begint ermee, net als het dagscherm. */
export function ScreenHead({ tone, title, style, children }: { tone: Tone; title: ReactNode; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className={`card screenhead ${tone}`} style={style}>
      <h1>{title}</h1>
      {children}
    </div>
  )
}

/** Regel met het logo bovenaan, zoals op het dagscherm. */
export const BrandBar = () => (
  <div className="brandbar">
    <Logo />
  </div>
)
