import { parseLabel, type LabelResult } from '../domain/label'
import { supabase } from './client'

/** Klein genoeg om te versturen, groot genoeg voor de kleine lettertjes. */
async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 2000 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.85)
}

export async function readLabelPhoto(file: File): Promise<LabelResult> {
  let image: string
  try {
    image = await shrink(file)
  } catch {
    throw new Error('Deze foto kan niet worden gelezen.')
  }
  const { data } = await supabase().auth.getSession()
  let response: Response
  try {
    response = await fetch('/api/label', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token ?? ''}` },
      body: JSON.stringify({ image }),
    })
  } catch {
    throw new Error('Geen internet. Probeer het later of typ de waarden over.')
  }
  const body = (await response.json().catch(() => ({}))) as { text?: string; detail?: string }
  if (response.status === 401) throw new Error('Log eerst in bij Account.')
  if (response.status === 429) throw new Error('De gratis daglimiet is bereikt. Typ de waarden over of probeer het morgen.')
  if (!response.ok || !body.text) {
    throw new Error(`Het etiket kon niet worden gelezen (${body.detail ?? response.status}). Typ de waarden over.`)
  }
  return parseLabel(body.text)
}
