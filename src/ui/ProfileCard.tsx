import { useEffect, useState, type ChangeEvent } from 'react'
import { BIO_MAX, loadCards, saveCard, type Card } from '../cloud/cards'
import { authMessage } from '../cloud/signup'
import { Avatar } from './Avatar'

/** Vierkante uitsnede uit het midden, klein genoeg om in de database te zetten. */
async function squarePhoto(file: File): Promise<string> {
  const image = await createImageBitmap(file)
  const side = Math.min(image.width, image.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.min(320, side)
  canvas
    .getContext('2d')!
    .drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.8)
}

/** Je eigen foto en tekstje, zoals vrienden ze zien. */
export function ProfileCard({ userId, username }: { userId: string; username: string }) {
  const [card, setCard] = useState<Card>()
  const [bio, setBio] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let current = true
    void loadCards([userId]).then(({ byId, missing, failed }) => {
      if (!current) return
      if (missing) return setError('Voer eerst de nieuwste schema.sql uit in Supabase.')
      if (failed) return setError('Je profiel kon niet worden geladen. Controleer je internet.')
      const mine = byId[userId] ?? { photo: null, bio: '' }
      setCard(mine)
      setBio(mine.bio)
    })
    return () => {
      current = false
    }
  }, [userId])

  async function save(next: Card) {
    setBusy(true)
    setError('')
    setMessage('')
    const { error } = await saveCard(userId, next)
    setBusy(false)
    if (error) return setError(authMessage(error.message))
    setCard(next)
    setMessage('Bewaard.')
  }

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const file = input.files?.[0]
    // Leegmaken, zodat dezelfde foto nog eens kiezen ook werkt.
    input.value = ''
    if (!file || !card) return
    let photo: string
    try {
      photo = await squarePhoto(file)
    } catch {
      return setError('Deze foto kan niet worden gelezen.')
    }
    await save({ ...card, photo })
  }

  return (
    <div className="card profilecard">
      <Avatar photo={card?.photo} name={username} big />
      {card && (
        <>
          <label className="filebutton">
            {card.photo ? 'Andere foto' : 'Foto toevoegen'}
            <input type="file" accept="image/*" onChange={(e) => void pick(e)} disabled={busy} />
          </label>
          {card.photo && (
            <button disabled={busy} onClick={() => void save({ ...card, photo: null })}>
              Verwijder foto
            </button>
          )}
          <label>
            Over mij
            <input value={bio} maxLength={BIO_MAX} placeholder="Bijv. 3x per week sporten" onChange={(e) => setBio(e.target.value)} />
          </label>
          {bio.trim() !== card.bio && (
            <button className="primary" disabled={busy} onClick={() => void save({ ...card, bio: bio.trim() })}>
              Bewaar tekst
            </button>
          )}
          <p className="muted">Je foto en tekst zijn alleen zichtbaar voor je vrienden.</p>
        </>
      )}
      {message && <p className="muted">{message}</p>}
      {error && (
        <p className="errors" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
