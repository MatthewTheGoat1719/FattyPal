import { Icon, type IconName } from './Icons'
import { BrandBar } from './ScreenHead'
import { Skeleton } from './Skeleton'

const NAV: [string, IconName][] = [
  ['Vandaag', 'today'],
  ['Producten', 'food'],
  ['', 'plus'],
  ['Vrienden', 'friends'],
  ['Account', 'account'],
]

/**
 * Wat je ziet voordat de app zelf is geladen: het dagscherm in laadvlakken.
 * Komt bij het bouwen in index.html te staan (vite.config.ts); React vervangt het.
 */
export const StartShell = () => (
  <main className="with-tabs startshell">
    <div className="day">
      <BrandBar />
      <div className="datebar">
        <i className="bone round" />
        <i className="bone title" />
        <i className="bone round" />
      </div>
      <div className="week">
        {NAV.concat(NAV.slice(0, 2)).map((_, i) => (
          <i key={i} className="bone" />
        ))}
      </div>
      <Skeleton kind="day" rows={4} label="FattyPal wordt geopend…" now />
    </div>
    <nav aria-hidden="true">
      {NAV.map(([label, icon]) => (
        <button key={icon} type="button" tabIndex={-1} className={label ? undefined : 'add'}>
          <Icon name={icon} />
          {label}
        </button>
      ))}
    </nav>
  </main>
)
