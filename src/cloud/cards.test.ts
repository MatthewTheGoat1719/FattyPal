import { describe, expect, it } from 'vitest'
import { isPhoto, toCard } from './cards'

describe('profielkaart van een ander', () => {
  it('toont alleen een echte JPEG, nooit een webadres', () => {
    expect(isPhoto('data:image/jpeg;base64,/9j/4AAQ==')).toBe(true)
    expect(isPhoto('https://example.com/volg.jpg')).toBe(false)
    expect(isPhoto('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false)
    expect(isPhoto('data:image/jpeg;base64,AA") url(https://x')).toBe(false)
  })

  it('vult ontbrekende of rare waarden veilig in', () => {
    expect(toCard({ photo: null, bio: null })).toEqual({ photo: null, bio: '' })
    expect(toCard({ bio: 'a'.repeat(500) }).bio).toHaveLength(160)
  })
})
