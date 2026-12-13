import { describe, expect, it } from 'vitest'
import { authMessage, signupError, type Signup } from './signup'

const good: Signup = {
  invite: 'testcode-123456',
  username: 'anna_1',
  displayName: 'Anna',
  email: 'anna@example.com',
  password: 'een-lang-wachtwoord',
}

describe('signupError', () => {
  it('accepteert geldige invoer', () => {
    expect(signupError(good)).toBeUndefined()
  })

  it.each<Partial<Signup>>([
    { invite: ' ' },
    { username: 'Anna' },
    { username: 'ab' },
    { displayName: '' },
    { email: 'anna@' },
    { password: 'kort' },
  ])('weigert %o', (wrong) => {
    expect(signupError({ ...good, ...wrong })).toBeTruthy()
  })
})

describe('authMessage', () => {
  it('vertaalt bekende meldingen en verzint niets bij onbekende', () => {
    expect(authMessage('Invalid login credentials')).toContain('klopt niet')
    expect(authMessage('User already registered')).toContain('al een account')
    expect(authMessage('Failed to fetch')).toContain('Geen verbinding')
    expect(authMessage('iets raars')).toContain('niet gelukt')
  })
})
