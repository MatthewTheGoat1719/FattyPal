import { expect, test } from 'vitest'
import { mayAskPush } from './push'

const fresh = { installed: true, supported: true, permission: 'default', declined: false } as const

test('vraagt om meldingen zolang dat nog kan', () => {
  expect(mayAskPush(fresh)).toBe(true)
  // Wel toestemming, maar dit toestel is nog niet aangemeld.
  expect(mayAskPush({ ...fresh, permission: 'granted' })).toBe(true)
})

test('vraagt niet na een weigering, na uitzetten of buiten het beginscherm', () => {
  expect(mayAskPush({ ...fresh, permission: 'denied' })).toBe(false)
  expect(mayAskPush({ ...fresh, declined: true })).toBe(false)
  expect(mayAskPush({ ...fresh, installed: false })).toBe(false)
  expect(mayAskPush({ ...fresh, supported: false, permission: undefined })).toBe(false)
})
