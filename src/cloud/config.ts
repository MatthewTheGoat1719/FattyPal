/**
 * Gegevens van het Supabase-project. Deze twee mogen openbaar zijn; de toegang
 * wordt door de regels in supabase/schema.sql bepaald. Zet hier nooit een
 * "secret" of "service_role" sleutel. Sleutel leeg = accounts staan uit.
 */
export const SUPABASE_URL: string = 'https://zaapkfsodukqhsuldyob.supabase.co'
export const SUPABASE_KEY: string = 'sb_publishable_sslCazs1aO0nYaxI-0mThg_vY4kqH7k'
export const CLOUD = SUPABASE_URL !== '' && SUPABASE_KEY !== ''

/**
 * Supabase wil een e-mailadres. De app maakt er zelf een van de gebruikersnaam;
 * op dit domein komt geen mail aan. Moet gelijk zijn aan dat in schema.sql.
 */
export const LOGIN_DOMAIN = 'fattypal.mwpporkoros.workers.dev'

/** Openbare helft van de sleutel voor meldingen. De geheime helft staat alleen bij Cloudflare (VAPID_PRIVATE_KEY). */
export const VAPID_PUBLIC_KEY = 'BMC0oOYkG7WhWY6BzTsJEYN6cWKCIDM-tt8V1jd2m4LWDIWhHsO6Vr49WY1pGUzBKUoHa55U9oBz104_oJzL0Wc'
