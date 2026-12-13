/** Eigen logo: een bord met een blaadje, plus de naam. Zie ook scripts/make-icons.mjs. */
export function Logo() {
  return (
    <div className="logo">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="25" r="20" className="logo-plate" />
        <circle cx="24" cy="25" r="13" className="logo-rim" />
        <path d="M17 31c0-10 7-15 16-15 0 10-6 16-16 15z" className="logo-leaf" />
        <path d="M17 31c4-5 8-8 12-10" className="logo-vein" />
      </svg>
      <span>
        Fatty<b>Pal</b>
      </span>
    </div>
  )
}
