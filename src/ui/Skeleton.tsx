import { useEffect, useState, type CSSProperties } from 'react'

export type SkeletonKind = 'day' | 'foods' | 'people' | 'stats' | 'profile' | 'lines' | 'settings'

/** Zo lang mag internet erover doen voordat er iets bij komt te staan. */
export const SLOW_MS = 8000

/** Eén grijs blokje op de plek van een tekst of getal, met de maat in rem. */
const Bone = ({ w, h = 0.8, className }: { w?: number | string; h?: number; className?: string }) => (
  <i className={className ? `bone ${className}` : 'bone'} style={{ width: typeof w === 'number' ? `${w}rem` : w, height: `${h}rem` }} />
)

/** De lichtvlek loopt schuin over de pagina: elke volgende rij is iets later. */
const later = (i: number) => ({ '--i': i }) as CSSProperties

const NAMES = [8.5, 6.5, 10, 7.5, 9]
const times = <T,>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i))

/** Het dagscherm: kopkaart met het grote getal en de drie vakjes, dan de maaltijden. */
const Day = ({ rows }: { rows: number }) => (
  <>
    <div className="card hero">
      <div className="energycard">
        <span className="energyrow">
          <span className="energyeaten">
            <Bone w={3} h={1.2} />
            <Bone w={4} />
          </span>
          <span className="energymain">
            <Bone w={8} h={3.1} />
            <Bone w={4.2} h={1} />
          </span>
        </span>
        <span className="energybar" />
        <span className="energyfoot">
          <Bone w={6} h={0.95} />
        </span>
      </div>
      <div className="trio">
        {['carbs', 'protein', 'fat'].map((key) => (
          <span key={key} className={`macro ${key}`}>
            <Bone w={4} />
            <Bone w={3.4} h={1.3} />
            <span className="macrobar" />
            <Bone w={3} />
          </span>
        ))}
      </div>
    </div>
    <div className="card bonerow" style={later(1)}>
      <Bone w={9} h={1.1} />
    </div>
    {times(rows, (i) => (
      <div key={i} className="card bonerow mealbones" style={later(i + 2)}>
        <Bone className="round" />
        <span>
          <Bone w={5.5} h={1} />
          <Bone w={9} />
        </span>
        <Bone className="key" />
      </div>
    ))}
  </>
)

const Foods = ({ rows }: { rows: number }) =>
  times(rows, (i) => (
    <div key={i} className="card bonerow" style={later(i)}>
      <Bone className="tile" />
      <span>
        <Bone w={NAMES[i % NAMES.length]} h={1} />
        <Bone w={5} h={0.7} />
        <Bone w={8} h={0.7} />
      </span>
      <Bone w={2.2} h={1.3} />
    </div>
  ))

const People = ({ rows }: { rows: number }) => (
  <div className="card">
    {times(rows, (i) => (
      <div key={i} className="bonerow">
        <Bone className="round" />
        <span>
          <Bone w={NAMES[(i + 1) % NAMES.length] - 2} h={1} />
          <Bone w={7} h={0.7} />
        </span>
        <Bone w={5} h={2.1} className="button" />
      </div>
    ))}
  </div>
)

const Stats = () => (
  <div className="weekstats">
    {times(3, (i) => (
      <span key={i}>
        <Bone w={3} h={1.1} />
        <Bone w={4.5} h={0.7} />
      </span>
    ))}
  </div>
)

const Profile = () => (
  <>
    <Bone w="100%" h={2.6} className="button" />
    <Bone w={4} />
    <Bone w="100%" h={2.6} className="field" />
    <Bone w="85%" className="middle" />
    <Bone w="40%" className="middle" />
  </>
)

const Lines = ({ rows }: { rows: number }) => times(rows, (i) => <Bone key={i} w={['82%', '64%', '73%'][i % 3]} h={0.85} />)

const Settings = ({ rows }: { rows: number }) =>
  times(rows, (i) => (
    <div key={i} className="bonerow">
      <span>
        <Bone w={NAMES[i % NAMES.length]} h={1} />
      </span>
      <Bone w={3} h={1.7} className="switchbone" />
    </div>
  ))

interface Props {
  kind?: SkeletonKind
  rows?: number
  label?: string
  /** Meteen tonen, zonder de korte wachttijd tegen flitsen (bij het openen van de app). */
  now?: boolean
  /** Komt van internet: zeg het erbij als dat lang duurt. */
  net?: boolean
}

/** Laadvlak in de vorm van wat er komt, zodat niets verspringt als het er is. */
export function Skeleton({ kind = 'lines', rows = 3, label = 'Laden…', now, net }: Props) {
  return (
    <div className={`skeleton ${kind}bones${now ? ' now' : ''}`} role="status" aria-label={label}>
      {kind === 'day' && <Day rows={rows} />}
      {kind === 'foods' && <Foods rows={rows} />}
      {kind === 'people' && <People rows={rows} />}
      {kind === 'stats' && <Stats />}
      {kind === 'profile' && <Profile />}
      {kind === 'lines' && <Lines rows={rows} />}
      {kind === 'settings' && <Settings rows={rows} />}
      {net && <Slow />}
    </div>
  )
}

function Slow() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_MS)
    return () => clearTimeout(timer)
  }, [])
  return slow ? <p className="muted">Dit duurt langer dan normaal. Controleer je internet.</p> : null
}
