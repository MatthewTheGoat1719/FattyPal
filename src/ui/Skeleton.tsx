/** Grijze voorbeeldvakken zolang iets nog laadt. */
export function Skeleton({ rows = 3, day = false, label = 'Laden…' }: { rows?: number; day?: boolean; label?: string }) {
  return (
    <div className="skeleton" role="status" aria-label={label}>
      {day && (
        <div className="card skeletonday">
          <i className="circle" />
          <span>
            <i />
            <i />
            <i />
          </span>
        </div>
      )}
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="card skeletonrow">
          <i className="circle" />
          <span>
            <i />
            <i />
          </span>
        </div>
      ))}
    </div>
  )
}
