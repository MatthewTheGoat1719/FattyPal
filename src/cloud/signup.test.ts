import { describe, expect, it } from 'vitest'
import { authMessage, loginEmail, signupError, type Signup } from './signup'

const good: Signup = { invite: 'testcode-123456', username: 'Anna_1', password: 'een-lang-wachtwoord' }

describe('signupError', () => {
  it('accepteert geldige invoer', () => {
    expect(signupError(good)).toBeUndefined()
  })

  it.each<Partial<Signup>>([{ invite: ' ' }, { username: 'ab' }, { username: 'anna b' }, { password: 'kort' }])(
    'weigert %o',
    (wrong) => {
      expect(signupError({ ...good, ...wrong })).toBeTruthy()
    },
  )
})

describe('loginEmail', () => {
  it('hangt niet af van hoofdletters of spaties', () => {
    expect(loginEmail(' Anna_1 ')).toBe(loginEmail('anna_1'))
  })
})

describe('authMessage', () => {
  it('vertaalt bekende meldingen en toont onbekende erbij', () => {
    expect(authMessage('Invalid login credentials')).toContain('klopt niet')
    expect(authMessage('User already registered')).toContain('al bezet')
    expect(authMessage('Failed to fetch')).toContain('Geen verbinding')
    expect(authMessage('iets raars')).toContain('iets raars')
  })
})
