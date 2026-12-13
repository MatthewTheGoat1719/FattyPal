/**
 * Gegevens van het Supabase-project. Deze twee mogen openbaar zijn; de toegang
 * wordt door de regels in supabase/schema.sql bepaald. Zet hier nooit een
 * "secret" of "service_role" sleutel. Sleutel leeg = accounts staan uit.
 */
export const SUPABASE_URL: string = 'https://zaapkfsodukqhsuldyob.supabase.co'
export const SUPABASE_KEY: string = ''
export const CLOUD = SUPABASE_URL !== '' && SUPABASE_KEY !== ''

/**
 * Supabase wil een e-mailadres. De app maakt er zelf een van de gebruikersnaam;
 * op dit domein komt geen mail aan. Moet gelijk zijn aan dat in schema.sql.
 */
export const LOGIN_DOMAIN = 'fattypal.mwpporkoros.workers.dev'
