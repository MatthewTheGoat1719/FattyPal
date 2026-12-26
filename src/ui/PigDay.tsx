import { roastFor } from '../domain/pig'
import { Popup } from './Popup'

const INK = '#4a1220'
const MUD = '#6b3f22'

/** Klein varkenssnuitje voor op een knop. */
export function Snout() {
  return (
    <svg className="snout" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9C1.500 6.500 1.800 3.800 2.500 2.500 5.500 2.600 7.500 4 8.500 6M20 9c2.500-2.500 2.200-5.200 1.500-6.500-3 .1-5 1.500-6 3.500" fill="#ff8ea2" stroke={INK} strokeWidth="1.300" />
      <ellipse cx="12" cy="13" rx="9.500" ry="8.800" fill="#ffb1bf" stroke={INK} strokeWidth="1.300" />
      <circle cx="8" cy="10.300" r="1.200" fill={INK} />
      <circle cx="16" cy="10.300" r="1.200" fill={INK} />
      <ellipse cx="12" cy="15" rx="4.600" ry="3.200" fill="#ff8ea2" stroke={INK} strokeWidth="1.100" />
      <ellipse cx="10.400" cy="15" rx=".8" ry="1.200" fill={INK} />
      <ellipse cx="13.600" cy="15" rx=".8" ry="1.200" fill={INK} />
    </svg>
  )
}

/** Huilend varken in de modder. */
export function SorryPig() {
  return (
    <svg className="sorrypig" viewBox="0 0 260 200" aria-hidden="true">
      <defs>
        <radialGradient id="varkenshuid" cx="38%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#ffd0d7" />
          <stop offset="60%" stopColor="#ff9db0" />
          <stop offset="100%" stopColor="#ee6f8a" />
        </radialGradient>
        <radialGradient id="modder" cx="40%" cy="20%" r="90%">
          <stop offset="0%" stopColor="#8f5a33" />
          <stop offset="100%" stopColor="#4e2b16" />
        </radialGradient>
        <clipPath id="bovenmodder">
          <rect width="260" height="192" />
        </clipPath>
      </defs>
      <g clipPath="url(#bovenmodder)" stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        {/* Buik en onderkin */}
        <ellipse cx="130" cy="188" rx="104" ry="62" fill="url(#varkenshuid)" />
        <ellipse cx="130" cy="140" rx="74" ry="30" fill="#f98ba0" />
        {/* Hangoren */}
        <path d="M70 58C42 40 26 50 20 78c-2 14 4 22 10 20 16-6 28-6 38-14z" fill="#ff8ea2" />
        <path d="M190 58c28-18 44-8 50 20 2 14-4 22-10 20-16-6-28-6-38-14z" fill="#ff8ea2" />
        <ellipse cx="130" cy="88" rx="80" ry="66" fill="url(#varkenshuid)" />
        {/* Ogen met zware oogleden */}
        <circle cx="100" cy="76" r="17" fill="#fff" />
        <circle cx="160" cy="76" r="17" fill="#fff" />
        <path d="M83 74a17 17 0 0 1 34-2z" fill="#ff8ea2" />
        <path d="M177 74a17 17 0 0 0-34-2z" fill="#ff8ea2" />
        <path d="M80 54l28-10M180 54l-28-10" fill="none" />
        {/* Mond en snuit */}
        <path d="M104 146q26-20 52 0" fill="none" />
        <ellipse cx="130" cy="112" rx="34" ry="22" fill="#ff8ea2" />
      </g>
      <g fill={INK}>
        <circle cx="102" cy="82" r="6.500" />
        <circle cx="158" cy="82" r="6.500" />
        <ellipse cx="118" cy="112" rx="5" ry="8.500" />
        <ellipse cx="142" cy="112" rx="5" ry="8.500" />
      </g>
      {/* Tranen */}
      <g fill="#8fdcff" stroke="#2b6d96" strokeWidth="2.500">
        <path className="tear" d="M88 98c-6 10-8 14-8 18a8 8 0 0 0 16 0c0-4-2-8-8-18z" />
        <path className="tear late" d="M172 98c-6 10-8 14-8 18a8 8 0 0 0 16 0c0-4-2-8-8-18z" />
      </g>
      {/* Modderspatten en kruimels */}
      <g fill={MUD}>
        <path d="M150 28c10-6 24-2 26 8 1 8-6 8-8 14s-12 4-12-2-14-14-6-20z" />
        <path d="M60 104c8-2 12 4 10 10s-10 8-14 4 0-12 4-14z" />
        <circle cx="186" cy="54" r="4" />
        <circle cx="142" cy="46" r="3" />
        <circle cx="198" cy="118" r="6" />
      </g>
      <g fill="#ffcf5a" stroke={INK} strokeWidth="1.500">
        <path d="M112 156l8 3-5 6zM146 160l8-2-2 7zM128 170l6 1-4 5z" />
      </g>
      <path d="M12 197c-14 0-8-13 6-16s18-1 28-5 20-10 36-3 24 9 42 4 30-10 48-2 26 1 38-4 24 3 32 6 24 20 8 20z" fill="url(#modder)" stroke={INK} strokeWidth="4" />
    </svg>
  )
}

/** Schandkaart boven een varkensdag; name is de vriend bij wie je kijkt. */
export function PigCard({ date, name, onUndo }: { date: string; name?: string; onUndo?: () => void }) {
  return (
    <section className="card pigcard">
      <span className="mud" aria-hidden="true" />
      <h2>Vet varken</h2>
      <div className="pigscene">
        <SorryPig />
        <span className="stamp">Gefaald</span>
      </div>
      <p className="verdict">{name ? `${name} is een loser.` : 'Je bent een loser.'}</p>
      <p className="roast">{roastFor(date)}</p>
      {onUndo && (
        <button type="button" onClick={onUndo}>
          Toch niet, haal het varken weg
        </button>
      )}
    </section>
  )
}

/** Eerst vragen: je vrienden krijgen er een melding van. */
export function PigConfirm({ username, onYes, onClose }: { username: string | undefined; onYes: () => void; onClose: () => void }) {
  return (
    <Popup step="varken" onClose={onClose}>
      <div className="pigconfirm">
        <SorryPig />
        <h2>Ben je een dik varken geweest?</h2>
        {username ? (
          <>
            <p>Al je vrienden zien het bij deze dag. Wie meldingen aan heeft, krijgt deze:</p>
            <div className="pushpreview">
              <img src="/icon-192.png" alt="" />
              <span>
                <b>🐷 Varkensalarm</b>
                {username} is een vet varken geweest.
              </span>
            </div>
          </>
        ) : (
          <p>Je bent niet ingelogd, dus alleen jij ziet het.</p>
        )}
        <button type="button" className="primary big" onClick={onYes}>
          Ja, ik ben een vet varken
        </button>
        <button type="button" className="big" onClick={onClose}>
          Nee, toch niet
        </button>
      </div>
    </Popup>
  )
}
