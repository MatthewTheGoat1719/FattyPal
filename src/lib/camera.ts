/**
 * iOS vraagt bij elke nieuwe start van de camera om toestemming en onthoudt die
 * niet voor een beginscherm-app (WebKit-bug 327237). Daarom blijft de camera na
 * een scan kort aan: een volgend product scannen vraagt dan niets.
 */
export const KEEP_MS = 2 * 60_000

let kept: MediaStream | undefined
let timer: ReturnType<typeof setTimeout> | undefined

const stop = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop())

/** Zet een bewaarde camera meteen uit, bijvoorbeeld als je de app verlaat. */
export function closeCamera() {
  clearTimeout(timer)
  if (kept) stop(kept)
  kept = undefined
}

export async function openCamera(): Promise<MediaStream> {
  clearTimeout(timer)
  const again = kept
  kept = undefined
  if (again?.getVideoTracks().some((track) => track.readyState === 'live')) return again
  return navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
    audio: false,
  })
}

/** Klaar met scannen: nog even bewaren, daarna gaat de camera vanzelf uit. */
export function releaseCamera(stream: MediaStream) {
  if (kept !== stream) closeCamera()
  if (document.visibilityState === 'hidden') return stop(stream)
  kept = stream
  timer = setTimeout(closeCamera, KEEP_MS)
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') closeCamera()
  })
}
