import { useState } from 'react'
import { ageOn, bmi, isHeightValue, type Body } from '../domain/body'
import { today } from '../domain/dates'
import { formatNumber, parseNumber } from '../lib/number'

/** Lengte en andere basisgegevens; elke wijziging wordt meteen bewaard. */
export function BodyCard({ body, kg, onSave }: { body: Body; kg?: number; onSave: (body: Body) => void }) {
  const [height, setHeight] = useState(body.heightCm ? String(body.heightCm).replace('.', ',') : '')
  const typed = parseNumber(height)
  const wrong = height.trim() !== '' && (typed === undefined || !isHeightValue(typed))

  return (
    <div className="card">
      <label className="row">
        Lengte (cm)
        <input
          inputMode="decimal"
          value={height}
          onChange={(e) => setHeight(e.target.value)}
          onBlur={() => !wrong && onSave({ ...body, heightCm: typed })}
        />
      </label>
      {wrong && <small className="invalid">Vul een lengte in tussen 50 en 260 cm.</small>}
      <label className="row">
        Geboortedatum
        <input
          type="date"
          className="moment"
          max={today()}
          value={body.birthDate ?? ''}
          onChange={(e) => onSave({ ...body, birthDate: e.target.value || undefined })}
        />
      </label>
      <label className="row">
        Geslacht
        <select value={body.sex ?? ''} onChange={(e) => onSave({ ...body, sex: (e.target.value || undefined) as Body['sex'] })}>
          <option value="">niet ingevuld</option>
          <option value="man">man</option>
          <option value="vrouw">vrouw</option>
          <option value="anders">anders</option>
        </select>
      </label>
      {(body.birthDate || (body.heightCm && kg)) && (
        <p className="muted">
          {[
            body.birthDate && `${ageOn(body.birthDate, today())} jaar`,
            body.heightCm && kg && `BMI ${formatNumber(bmi(kg, body.heightCm), 1)}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
    </div>
  )
}
