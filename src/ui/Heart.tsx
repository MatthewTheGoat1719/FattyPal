import { useId } from 'react'

const HEART = 'M12 20.5C5 15.6 2.5 12.3 2.5 8.6A4.9 4.9 0 0 1 12 6.7a4.9 4.9 0 0 1 9.5 1.9c0 3.7-2.5 7-9.5 11.9z'

/** Hartje dat zich als met vloeistof vult zodra iets favoriet is. */
export function Heart({ on }: { on: boolean }) {
  const id = `hart${useId().replace(/[^a-z0-9]/gi, '')}`
  return (
    <svg className={on ? 'heart on' : 'heart'} viewBox="0 0 24 24" aria-hidden="true">
      <clipPath id={id}>
        <path d={HEART} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <g className="level">
          <path className="wave" d="M-24 2q3-2.4 6 0t6 0 6 0 6 0 6 0 6 0 6 0 6 0 6 0 6 0V28H-24z" />
        </g>
      </g>
      <path className="outline" d={HEART} />
    </svg>
  )
}
