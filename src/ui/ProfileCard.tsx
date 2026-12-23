import { useEffect, useState, type ChangeEvent } from 'react'
import { BIO_MAX, loadCards, saveCard, type Card } from '../cloud/cards'
import { authMessage } from '../cloud/signup'
import { Avatar } from './Avatar'
import { CropDialog, PROFILE_PHOTO } from './CropDialog'
import { Skeleton } from './Skeleton'

/** Je eigen foto en tekstje, zoals vrienden ze zien. */
export function ProfileCard({ userId, username }: { userId: string; username: string }) {
  const [card, setCard] = useState<Card>()
  const [bio, setBio] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [file, setFile] = useState<File>()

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

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const chosen = input.files?.[0]
    // Leegmaken, zodat dezelfde foto nog eens kiezen ook werkt.
    input.value = ''
    setError('')
    setMessage('')
    if (chosen) setFile(chosen)
  }

  return (
    <div className="card profilecard">
      <Avatar photo={card?.photo} name={username} big />
      {!card && !error && <Skeleton kind="profile" net />}
      {card && (
        <>
          <label className="filebutton">
            {card.photo ? 'Andere foto' : 'Foto toevoegen'}
            <input type="file" accept="image/*" onChange={pick} disabled={busy} />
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
      {file && card && (
        <CropDialog
          file={file}
          output={PROFILE_PHOTO}
          round
          onCancel={() => setFile(undefined)}
          onError={() => {
            setFile(undefined)
            setError('Deze foto kan niet worden gelezen.')
          }}
          onDone={(photo) => {
            setFile(undefined)
            void save({ ...card, photo })
          }}
        />
      )}
      {error && (
        <p className="errors" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
