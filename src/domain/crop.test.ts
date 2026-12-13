import { describe, expect, it } from 'vitest'
import { clampCrop, cropSide, dragCrop, MAX_ZOOM, startCrop } from './crop'

const landscape = { width: 900, height: 600 }

describe('uitsnede', () => {
  it('begint in het midden met het grootste vierkant', () => {
    expect(startCrop(landscape)).toEqual({ zoom: 1, x: 450, y: 300 })
    expect(cropSide(landscape, 1)).toBe(600)
    expect(cropSide(landscape, 2)).toBe(300)
  })

  it('blijft binnen de foto', () => {
    expect(clampCrop(landscape, { zoom: 1, x: 0, y: 0 })).toEqual({ zoom: 1, x: 300, y: 300 })
    expect(clampCrop(landscape, { zoom: 2, x: 9999, y: 9999 })).toEqual({ zoom: 2, x: 750, y: 450 })
  })

  it('begrenst de zoom', () => {
    expect(clampCrop(landscape, { zoom: 0.2, x: 450, y: 300 }).zoom).toBe(1)
    expect(clampCrop(landscape, { zoom: 100, x: 450, y: 300 }).zoom).toBe(MAX_ZOOM)
  })

  it('schuift de foto met de vinger mee', () => {
    // Venster van 300 px toont 600 px foto: 10 px vinger is 20 px foto.
    expect(dragCrop(landscape, startCrop(landscape), 10, 0, 300)).toEqual({ zoom: 1, x: 430, y: 300 })
    // Bij 2x zoom toont het venster 300 px: 10 px vinger is 10 px foto.
    expect(dragCrop(landscape, { zoom: 2, x: 450, y: 300 }, 0, -10, 300)).toEqual({ zoom: 2, x: 450, y: 310 })
  })
})
