import { expect, it } from 'vitest'
import { canPig, roastFor, ROASTS } from './pig'

it('mag voor vandaag en gisteren, niet voor morgen of vorige week', () => {
  expect(canPig('2026-12-26', '2026-12-26')).toBe(true)
  expect(canPig('2026-12-31', '2027-01-01')).toBe(true)
  expect(canPig('2026-12-24', '2026-12-26')).toBe(false)
  expect(canPig('2026-12-27', '2026-12-26')).toBe(false)
})

it('geeft bij dezelfde dag dezelfde grap, en de dag erna een andere', () => {
  expect(ROASTS).toContain(roastFor('2026-12-26'))
  expect(roastFor('2026-12-26')).toBe(roastFor('2026-12-26'))
  expect(roastFor('2026-12-26')).not.toBe(roastFor('2026-12-27'))
})
