import { Icon } from './Icons'

/** Productnaam, met een klokje als je het eerder at. */
export function FoodName({ name, used }: { name: string; used: boolean }) {
  return (
    <b className="foodname">
      {name}
      {used && (
        <i className="usedmark" role="img" aria-label="eerder gegeten">
          <Icon name="history" />
        </i>
      )}
    </b>
  )
}
