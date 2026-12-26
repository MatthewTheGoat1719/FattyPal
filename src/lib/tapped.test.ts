import { expect, it } from 'vitest'
import { tapTarget } from './tapped'

const ID = '11111111-1111-4111-8111-111111111111'

it('opent bij elke melding het juiste scherm', () => {
  expect(tapTarget('maaltijd:lunch:2026-12-26')).toEqual({ to: 'add', meal: 'lunch', date: '2026-12-26' })
  expect(tapTarget(`bericht:${ID}:2026-12-25:abc`)).toEqual({ to: 'day', date: '2026-12-25' })
  expect(tapTarget(`duim:${ID}:2026-12-25`)).toEqual({ to: 'day', date: '2026-12-25' })
  expect(tapTarget(`varken:${ID}:2026-12-26`)).toEqual({ to: 'friend', id: ID, date: '2026-12-26' })
  expect(tapTarget(`verzoek:${ID}:2026-12-26`)).toEqual({ to: 'friends' })
  expect(tapTarget(`post:${ID}`)).toEqual({ to: 'day' })
})

it('doet niets met een proefmelding of iets onbekends', () => {
  for (const tag of ['test:2026-12-26 12:00:00+00', 'maaltijd:brunch:2026-12-26', 'maaltijd:lunch', 'varken:x:2026-12-26', 'varken', '']) {
    expect(tapTarget(tag)).toBeUndefined()
  }
})
