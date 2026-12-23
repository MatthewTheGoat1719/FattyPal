import { useState, type FormEvent } from 'react'
import { chartScale, isWeightValue, nowLocal, type Weight } from '../domain/body'
import { formatNumber, parseNumber } from '../lib/number'
import { ScreenHead } from './ScreenHead'

interface Props {
  /** Oudste eerst. */
  weights: Weight[]
  onSave: (weight: Weight) => void
  onDelete: (id: string) => void
  onBack: () => void
}

const RANGES = { 30: '30 dagen', 90: '90 dagen', 365: '1 jaar', 0: 'Alles' } as const

const shortDate = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short' })
const fullDate = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' })
export const momentText = (at: string) => `${fullDate.format(new Date(at))} ${at.slice(11)}`

function Chart({ weights }: { weights: Weight[] }) {
  const [picked, setPicked] = useState<string>()
  const { low, high, points } = chartScale(weights, 270, 130)
  const shown = points.find((p) => p.id === picked) ?? points[points.length - 1]

  /** Vinger of muis: de dichtstbijzijnde meting. */
  const pick = (clientX: number, box: DOMRect) => {
    const x = ((clientX - box.left) / box.width) * 320 - 40
    setPicked(points.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)).id)
  }

  return (
    <>
      <p className="hero-number">
        <strong>{formatNumber(shown.kg, 1)} kg</strong>
        <small>{momentText(shown.at)}</small>
      </p>
      <svg
        className="chart"
        viewBox="0 0 320 160"
        role="img"
        aria-label="Gewicht over tijd"
        onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
      >
        <g transform="translate(40 8)">
          {[high, (high + low) / 2, low].map((value, i) => (
            <g key={i}>
              <line x1="0" x2="270" y1={i * 65} y2={i * 65} className="grid" />
              <text x="-8" y={i * 65 + 4} textAnchor="end">
                {formatNumber(value, 1)}
              </text>
            </g>
          ))}
          <text x="0" y="148">
            {shortDate.format(new Date(points[0].at))}
          </text>
          {points.length > 1 && (
            <text x="270" y="148" textAnchor="end">
              {shortDate.format(new Date(points[points.length - 1].at))}
            </text>
          )}
          <line x1={shown.x} x2={shown.x} y1="0" y2="130" className="cross" />
          <polyline points={points.map((p) => `${p.x},${p.y}`).join(' ')} className="line-series" />
          {/* Bij veel metingen alleen de gekozen stip. */}
          {(points.length <= 30 ? points : [shown]).map((p) => (
            <circle key={p.id} cx={p.x} cy={p.y} r={p.id === shown.id ? 5 : 4} className="dot" />
          ))}
        </g>
      </svg>
    </>
  )
}

export function WeightScreen({ weights, onSave, onDelete, onBack }: Props) {
  const [kg, setKg] = useState('')
  // Leeg = nu; pas invullen als de gebruiker het aanpast.
  const [at, setAt] = useState('')
  const [now] = useState(() => nowLocal())
  const [days, setDays] = useState<keyof typeof RANGES>(90)
  const [error, setError] = useState('')

  const from = days ? nowLocal(new Date(Date.now() - days * 86_400_000)) : ''
  const shown = weights.filter((w) => w.at >= from)

  function submit(e: FormEvent) {
    e.preventDefault()
    const value = parseNumber(kg)
    if (value === undefined || !isWeightValue(value)) return setError('Vul een gewicht in tussen 20 en 400 kg.')
    setError('')
    onSave({ id: crypto.randomUUID(), at: at || nowLocal(), kg: value })
    setKg('')
    setAt('')
  }

  return (
    <>
      <header>
        <button onClick={onBack}>‹ Account</button>
      </header>
      <ScreenHead tone="weight" title="Gewicht">
        <div className="segments four">
          {(Object.keys(RANGES).map(Number) as (keyof typeof RANGES)[])
            .sort((a, b) => (a || 9999) - (b || 9999))
            .map((key) => (
              <button key={key} aria-pressed={days === key} onClick={() => setDays(key)}>
                {RANGES[key]}
              </button>
            ))}
        </div>
        {shown.length > 0 ? (
          <Chart weights={shown} />
        ) : (
          <p className="muted">{weights.length ? 'Geen metingen in deze periode.' : 'Vul hieronder je eerste gewicht in.'}</p>
        )}
      </ScreenHead>

      <form className="card" onSubmit={submit} noValidate>
        <label className="row">
          Gewicht (kg)
          <input inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} />
        </label>
        <label className="row">
          Datum en tijd
          <input type="datetime-local" className="moment" value={at || now} onChange={(e) => setAt(e.target.value)} />
        </label>
        {error && <small className="invalid">{error}</small>}
        <button type="submit" className="primary big">
          Toevoegen
        </button>
      </form>

      {weights.length > 0 && (
        <>
          <h3>Metingen</h3>
          <ul className="card people list">
            {[...weights].reverse().map((w) => (
              <li key={w.id}>
                <span>
                  {formatNumber(w.kg, 1)} kg
                  <small className="muted">{momentText(w.at)}</small>
                </span>
                <button
                  onClick={() => {
                    if (confirm(`Meting van ${formatNumber(w.kg, 1)} kg verwijderen?`)) onDelete(w.id)
                  }}
                >
                  Verwijder
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
