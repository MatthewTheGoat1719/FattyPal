import { describe, expect, it } from 'vitest'
import { backupDue } from './reminder'

describe('backupDue', () => {
  const today = '2026-12-31'

  it('zwijgt zonder dagboek', () => {
    expect(backupDue(null, undefined, today)).toBe(false)
  })

  it('herinnert na een week zonder back-up', () => {
    expect(backupDue(null, '2026-12-25', today)).toBe(false)
    expect(backupDue(null, '2026-12-24', today)).toBe(true)
  })

  it('herinnert twee weken na de vorige back-up', () => {
    expect(backupDue('2026-12-18', '2026-01-01', today)).toBe(false)
    expect(backupDue('2026-12-17', '2026-01-01', today)).toBe(true)
  })
})
