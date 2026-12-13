/** Wat dit toestel al online heeft gezet: regel-id naar een vingerafdruk. */
export type Uploaded = Record<string, string>

/** Kleine vingerafdruk (FNV-1a), genoeg om te zien of een regel is veranderd. */
export function fingerprint(text: string): string {
  let hash = 2166136261
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619)
  return (hash >>> 0).toString(36)
}

/**
 * Alleen wat nieuw of veranderd is gaat omhoog, en alleen wat dit toestel zelf
 * had geplaatst kan het weer weghalen: een tweede, leeg toestel wist dus niets.
 */
/**
 * Een gedeeld product met zijn foto. De database weigert rijen boven 30 kB; past
 * de foto er niet bij (groot recept), dan gaat het product zonder foto.
 */
export function withPhoto<T extends { photo?: string }>(product: T, photo: string | undefined): T {
  const next = { ...product, photo: photo ?? product.photo }
  if (!next.photo || JSON.stringify(next).length > 27_000) delete next.photo
  return next
}

export function planSync<T extends { id: string }>(entries: T[], uploaded: Uploaded) {
  const next: Uploaded = {}
  const upsert = entries.filter((entry) => {
    next[entry.id] = fingerprint(JSON.stringify(entry))
    return uploaded[entry.id] !== next[entry.id]
  })
  const remove = Object.keys(uploaded).filter((id) => !(id in next))
  return { upsert, remove, next }
}
