import { describe, expect, it } from 'vitest'
import { streak } from './streak'

const today = '2026-12-14'

describe('reeks dagen', () => {
  it('telt de dagen achter elkaar tot en met vandaag', () => {
    expect(streak(['2026-12-12', '2026-12-13', '2026-12-14'], today)).toBe(3)
  })

  it('breekt niet als vandaag nog leeg is', () => {
    expect(streak(['2026-12-12', '2026-12-13'], today)).toBe(2)
  })

  it('stopt bij een gat', () => {
    expect(streak(['2026-12-10', '2026-12-11', '2026-12-14'], today)).toBe(1)
    expect(streak(['2026-12-12'], today)).toBe(0)
  })

  it('loopt door over een maand- en jaargrens', () => {
    expect(streak(['2026-12-31', '2027-01-01'], '2027-01-01')).toBe(2)
  })

  it('negeert dagen in de toekomst en dubbele datums', () => {
    expect(streak(['2026-12-14', '2026-12-14', '2026-12-15'], today)).toBe(1)
    expect(streak([], today)).toBe(0)
  })
})
