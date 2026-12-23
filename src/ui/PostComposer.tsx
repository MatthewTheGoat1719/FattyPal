import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../cloud/client'
import { authMessage } from '../cloud/signup'
import { dateLabel } from '../domain/dates'
import type { StoredPost } from './DailyPost'
import { Popup } from './Popup'
import { ScreenHead } from './ScreenHead'

interface Props {
  date: string
  posts: StoredPost[]
  onChange: () => Promise<void>
  onClose: () => void
}

/** Verkleint een foto tot een JPEG van hoogstens 1000 pixels. */
async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 1000 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.75)
}

export function PostComposer({ date, posts, onChange, onClose }: Props) {
  const [body, setBody] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [everyone, setEveryone] = useState(true)
  const [chosen, setChosen] = useState<string[]>([])
  const [people, setPeople] = useState<{ id: string; username: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    void supabase()
      .from('profiles')
      .select('id, username')
      .order('username')
      .then(async ({ data, error }) => {
        if (error) return setError(authMessage(error.message))
        const me = (await supabase().auth.getSession()).data.session?.user.id
        setPeople(data.filter((person) => person.id !== me))
      })
  }, [])

  const names = (post: StoredPost) =>
    post.for_all
      ? 'iedereen'
      : post.post_recipients.map((r) => people.find((p) => p.id === r.user_id)?.username ?? '…').join(', ')

  async function run(action: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true)
    setError('')
    const { error } = await action()
    setBusy(false)
    if (error) {
      setError(authMessage(error.message))
      return false
    }
    await onChange()
    return true
  }

  async function publish() {
    if (!body.trim() && !photo) return setError('Schrijf een tekst of kies een foto.')
    if (!everyone && chosen.length === 0) return setError('Kies minstens één persoon.')
    const ok = await run(() =>
      supabase().rpc('create_post', {
        day: date,
        body: body.trim(),
        photo,
        recipients: everyone ? null : chosen,
      }),
    )
    if (ok) onClose()
  }

  // Buiten het dagscherm plaatsen, anders tellen vegen en schuiven mee.
  return createPortal(
    <div onTouchStart={(e) => e.stopPropagation()} onTouchEnd={(e) => e.stopPropagation()}>
      <Popup step="bericht" onClose={onClose}>
        <ScreenHead tone="message" title="Bericht">
          <p>{dateLabel(date)}</p>
        </ScreenHead>
        {error && (
          <p className="errors" role="alert">
            {error}
          </p>
        )}
        <div className="card">
          <textarea
            aria-label="Tekst of quote"
            placeholder="Tekst of quote"
            rows={4}
            maxLength={500}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <label className="filebutton">
            {photo ? 'Andere foto' : 'Foto toevoegen'}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  void shrink(file)
                    .then(setPhoto)
                    .catch(() => setError('Deze foto kan niet worden gelezen.'))
                }
              }}
            />
          </label>
          {photo && (
            <figure className="post">
              <img src={photo} alt="Gekozen foto" />
              <button className="link" onClick={() => setPhoto(null)}>
                Foto weghalen
              </button>
            </figure>
          )}
        </div>

        <h3>Voor wie</h3>
        <div className="card">
          <label className="check">
            <input type="radio" checked={everyone} onChange={() => setEveryone(true)} /> Iedereen
          </label>
          <label className="check">
            <input type="radio" checked={!everyone} onChange={() => setEveryone(false)} /> Gekozen personen
          </label>
          {!everyone &&
            people.map((person) => (
              <label key={person.id} className="check">
                <input
                  type="checkbox"
                  checked={chosen.includes(person.id)}
                  onChange={(e) =>
                    setChosen(e.target.checked ? [...chosen, person.id] : chosen.filter((id) => id !== person.id))
                  }
                />
                {person.username}
              </label>
            ))}
        </div>
        <button className="primary big" disabled={busy} onClick={() => void publish()}>
          Plaatsen
        </button>

        {posts.length > 0 && (
          <>
            <h3>Al geplaatst op deze dag</h3>
            <ul className="card people list">
              {posts.map((post) => (
                <li key={post.id}>
                  <span>
                    {post.body || 'Foto'}
                    <small className="muted"> · voor {names(post)}</small>
                  </span>
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (confirm('Dit bericht verwijderen?')) {
                        void run(() => supabase().from('posts').delete().eq('id', post.id))
                      }
                    }}
                  >
                    Verwijder
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Popup>
    </div>,
    document.body,
  )
}
