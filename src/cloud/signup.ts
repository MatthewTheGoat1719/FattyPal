import { LOGIN_DOMAIN } from './config'

export interface Signup {
  invite: string
  username: string
  password: string
}

export const loginEmail = (username: string) => `${username.trim().toLowerCase()}@${LOGIN_DOMAIN}`

/** Zelfde regels als in supabase/schema.sql. Geeft de eerste fout, of niets. */
export function signupError(s: Signup): string | undefined {
  if (!s.invite.trim()) return 'Vul je uitnodigingscode in.'
  if (!/^[A-Za-z0-9_]{3,20}$/.test(s.username.trim())) {
    return 'Gebruikersnaam: 3 tot 20 tekens; alleen letters, cijfers en _.'
  }
  if (s.password.length < 10) return 'Kies een wachtwoord van minstens 10 tekens.'
}

/** Meldingen van Supabase in het Nederlands. */
export function authMessage(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'Gebruikersnaam of wachtwoord klopt niet.'
  if (/already registered/i.test(message)) return 'Deze gebruikersnaam is al bezet.'
  if (/email not confirmed/i.test(message)) return 'Zet in Supabase "Confirm email" uit en maak het account opnieuw.'
  if (/should be different/i.test(message)) return 'Kies een ander wachtwoord dan je huidige.'
  if (/password/i.test(message)) return 'Dit wachtwoord is te zwak. Kies een langer of minder gewoon wachtwoord.'
  if (/rate limit|too many/i.test(message)) return 'Te veel pogingen. Wacht even en probeer het opnieuw.'
  if (/fetch|network/i.test(message)) return 'Geen verbinding. Controleer je internet.'
  // De technische melding erbij, anders is niet te achterhalen wat er mis is.
  return `Dat is niet gelukt. (${message})`
}
