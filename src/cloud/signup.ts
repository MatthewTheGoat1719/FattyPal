export interface Signup {
  invite: string
  username: string
  displayName: string
  email: string
  password: string
}

/** Zelfde regels als in supabase/schema.sql. Geeft de eerste fout, of niets. */
export function signupError(s: Signup): string | undefined {
  if (!s.invite.trim()) return 'Vul je uitnodigingscode in.'
  if (!/^[a-z0-9_]{3,20}$/.test(s.username)) {
    return 'Gebruikersnaam: 3 tot 20 tekens; alleen kleine letters, cijfers en _.'
  }
  const name = s.displayName.trim()
  if (!name || name.length > 40) return 'Vul een naam in van hoogstens 40 tekens.'
  if (!/^\S+@\S+\.\S+$/.test(s.email.trim())) return 'Dit e-mailadres klopt niet.'
  if (s.password.length < 10) return 'Kies een wachtwoord van minstens 10 tekens.'
}

/** Meldingen van Supabase in het Nederlands. */
export function authMessage(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'E-mailadres of wachtwoord klopt niet.'
  if (/already registered/i.test(message)) return 'Er is al een account met dit e-mailadres.'
  if (/email not confirmed/i.test(message)) return 'Bevestig eerst je e-mailadres via de mail die je kreeg.'
  if (/password/i.test(message)) return 'Dit wachtwoord is te zwak. Kies een langer of minder gewoon wachtwoord.'
  if (/rate limit|too many/i.test(message)) return 'Te veel pogingen. Wacht even en probeer het opnieuw.'
  if (/fetch|network/i.test(message)) return 'Geen verbinding. Controleer je internet.'
  return 'Dat is niet gelukt. Probeer het later opnieuw.'
}
