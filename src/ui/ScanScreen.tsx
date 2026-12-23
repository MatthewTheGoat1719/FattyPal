import { useContext, useEffect, useRef, useState } from 'react'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { isValidBarcode, sameBarcode } from '../domain/barcode'
import { today } from '../domain/dates'
import { fetchOffProduct } from '../domain/off'
import type { Product } from '../domain/product'
import { decodeBarcode, setupDecoder } from '../lib/decode'
import { openCamera, releaseCamera } from '../lib/camera'
import { saveScanMode, scanMode, type ScanMode } from '../lib/installed'
import { decodePhoto } from '../lib/photo'
import { Icon } from './Icons'
import { ShopContext } from './shop'
import { ScreenHead } from './ScreenHead'
import { Skeleton } from './Skeleton'

setupDecoder({
  overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) },
})

interface Props {
  products: Product[]
  onFound: (product: Product) => void
  onCreate: (barcode: string) => void
  onBack: () => void
}

type State =
  | { name: 'scanning' }
  | { name: 'loading'; code: string }
  | { name: 'missing' | 'error'; code: string }

export default function ScanScreen({ products, onFound, onCreate, onBack }: Props) {
  const shop = useContext(ShopContext)
  const [state, setState] = useState<State>({ name: 'scanning' })
  const [manual, setManual] = useState('')
  const [cameraError, setCameraError] = useState('')
  const [mode, setMode] = useState(scanMode)
  const [photo, setPhoto] = useState<'reading' | 'failed'>()
  // Pas tonen als het beeld er staat, anders verspringt het op de iPhone.
  const [live, setLive] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  // Na "Annuleer" mag een nog lopende zoekopdracht niets meer doen.
  const active = useRef(true)
  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])

  async function lookUp(code: string) {
    // Eigen (gecorrigeerde) producten gaan voor.
    const own = products
      .filter((p) => p.source === 'own' && sameBarcode(p.barcode, code))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
    if (own) return onFound(own)

    setState({ name: 'loading', code })
    const result = await fetchOffProduct(code, today())
    if (!active.current) return
    if (result.status === 'found') return onFound(result.product)
    const saved = products.find((p) => p.source === 'off' && sameBarcode(p.barcode, code))
    if (saved) return onFound(saved)
    // Zonder internet: de lijst op het toestel.
    const listed = shop?.byId(`off:${code}`) ?? shop?.byId(`off:0${code}`)
    if (listed) return onFound(listed)
    setState({ name: result.status, code })
  }

  const scanning = state.name === 'scanning'
  const streaming = scanning && mode === 'live'
  const lookUpRef = useRef(lookUp)
  useEffect(() => {
    lookUpRef.current = lookUp
  })

  useEffect(() => {
    if (!streaming) return
    let stopped = false
    let stream: MediaStream | undefined
    let timer = 0
    const canvas = document.createElement('canvas')

    async function frame() {
      const element = video.current
      if (stopped || !element) return
      if (element.videoWidth > 0) {
        canvas.width = element.videoWidth
        canvas.height = element.videoHeight
        const context = canvas.getContext('2d', { willReadFrequently: true })!
        context.drawImage(element, 0, 0)
        try {
          const code = await decodeBarcode(context.getImageData(0, 0, canvas.width, canvas.height))
          if (code && !stopped) return void lookUpRef.current(code)
        } catch {
          setCameraError('De barcodelezer kon niet worden geladen. Typ de barcode hieronder.')
          return
        }
      }
      timer = window.setTimeout(frame, 150)
    }

    async function start() {
      try {
        const media = await openCamera()
        if (stopped) return releaseCamera(media)
        stream = media
        video.current!.srcObject = media
        await video.current!.play()
        void frame()
      } catch {
        if (!stopped) setCameraError('De camera is niet beschikbaar. Maak een foto van de barcode of typ de cijfers.')
      }
    }

    setCameraError('')
    void start()
    return () => {
      stopped = true
      setLive(false)
      clearTimeout(timer)
      if (stream) releaseCamera(stream)
    }
  }, [streaming])

  function choose(next: ScanMode) {
    saveScanMode(next)
    setPhoto(undefined)
    setMode(next)
    setState({ name: 'scanning' })
  }

  async function readPhoto(file: File) {
    setPhoto('reading')
    let code: string | undefined
    try {
      code = await decodePhoto(file)
    } catch {
      code = undefined
    }
    if (!active.current) return
    setPhoto(code ? undefined : 'failed')
    if (code) void lookUp(code)
  }

  const manualCode = manual.replace(/\s/g, '')

  return (
    <>
      <header>
        <button onClick={onBack}>‹ Terug</button>
      </header>
      <ScreenHead tone="today" title="Scan de barcode">
        {streaming && !cameraError && <p>Houd de streepjescode recht voor de camera, op ongeveer 15 cm.</p>}
      </ScreenHead>

      {scanning && mode === 'photo' && (
        <div className="card scanphoto">
          <Icon name="scan" />
          {photo === 'failed' ? (
            <p role="alert">Geen barcode gevonden. Zorg dat de streepjes scherp en helemaal in beeld zijn.</p>
          ) : (
            <p>Maak een foto van de streepjescode.</p>
          )}
          <label className={`filebutton primaryfile progressbutton ${photo === 'reading' ? 'busy' : ''}`} aria-busy={photo === 'reading'}>
            <i className="fill" aria-hidden="true" />
            <span>{photo === 'reading' ? 'Barcode lezen…' : photo === 'failed' ? 'Nieuwe foto' : 'Maak een foto'}</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              disabled={photo === 'reading'}
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void readPhoto(file)
              }}
            />
          </label>
        </div>
      )}
      {streaming && !cameraError && (
        <>
          <div className={live ? 'viewfinder live' : 'viewfinder'}>
            <video ref={video} playsInline muted onPlaying={() => setTimeout(() => setLive(true), 250)} />
          </div>
        </>
      )}
      {streaming && cameraError && <p className="warnings">{cameraError}</p>}

      {scanning && photo !== 'reading' && (
        <button type="button" className="link scanswitch" onClick={() => choose(mode === 'photo' ? 'live' : 'photo')}>
          {mode === 'photo' ? 'Scan met de camera in de app' : 'Vraagt iOS steeds toestemming? Maak een foto'}
        </button>
      )}

      {state.name === 'loading' && (
        <section className="lookup">
          <p>Zoeken naar {state.code}…</p>
          <Skeleton kind="foods" rows={1} net />
        </section>
      )}
      {(state.name === 'missing' || state.name === 'error') && (
        <div className="card">
          <p>
            {state.name === 'missing'
              ? `${state.code} staat niet in Open Food Facts.`
              : `Ophalen van ${state.code} is niet gelukt. Controleer je internetverbinding.`}
          </p>
          <div className="buttons">
            <button className="primary" onClick={() => onCreate(state.code)}>
              Etiket overtypen
            </button>
            {state.name === 'error' && <button onClick={() => void lookUp(state.code)}>Opnieuw</button>}
            <button onClick={() => setState({ name: 'scanning' })}>Opnieuw scannen</button>
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (isValidBarcode(manualCode)) void lookUp(manualCode)
        }}
      >
        <label>
          Of typ de cijfers onder de streepjes
          <input inputMode="numeric" value={manual} onChange={(e) => setManual(e.target.value)} />
        </label>
        {manualCode.length >= 8 && !isValidBarcode(manualCode) && (
          <small className="invalid">Deze barcode klopt niet. Controleer de cijfers.</small>
        )}
        <button type="submit" disabled={!isValidBarcode(manualCode) || state.name === 'loading'}>
          Zoek
        </button>
      </form>
    </>
  )
}
