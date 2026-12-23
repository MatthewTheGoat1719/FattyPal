import { afterEach, beforeEach, expect, it, vi } from 'vitest'

function fakeStream() {
  const track = { readyState: 'live', stop: () => void (track.readyState = 'ended') }
  return { track, getTracks: () => [track], getVideoTracks: () => [track] }
}
const getUserMedia = vi.fn(async () => fakeStream())
const page = { visibilityState: 'visible', hide: () => {}, addEventListener: (_: string, f: () => void) => void (page.hide = f) }

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  getUserMedia.mockClear()
  page.visibilityState = 'visible'
  vi.stubGlobal('document', page)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('vraagt bij een volgende scan niet opnieuw om de camera', async () => {
  const { openCamera, releaseCamera } = await import('./camera')
  const first = await openCamera()
  releaseCamera(first)
  expect(await openCamera()).toBe(first)
  expect(getUserMedia).toHaveBeenCalledTimes(1)
})

it('zet de camera na twee minuten uit', async () => {
  const { openCamera, releaseCamera, KEEP_MS } = await import('./camera')
  const first = await openCamera()
  releaseCamera(first)
  vi.advanceTimersByTime(KEEP_MS)
  expect(first.getTracks()[0].readyState).toBe('ended')
  expect(await openCamera()).not.toBe(first)
})

it('zet de camera meteen uit als je de app verlaat', async () => {
  const { openCamera, releaseCamera } = await import('./camera')
  const first = await openCamera()
  releaseCamera(first)
  page.visibilityState = 'hidden'
  page.hide()
  expect(first.getTracks()[0].readyState).toBe('ended')
})
