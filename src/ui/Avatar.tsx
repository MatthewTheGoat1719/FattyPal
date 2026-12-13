export function Avatar({ photo, name, big }: { photo?: string | null; name: string; big?: boolean }) {
  const size = big ? 'avatar bigavatar' : 'avatar'
  return photo ? (
    <img className={size} src={photo} alt="" />
  ) : (
    <span className={size} aria-hidden="true">
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}
