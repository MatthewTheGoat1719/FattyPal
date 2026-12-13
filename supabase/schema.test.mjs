// Draait het schema in een echte Postgres (PGlite), met een nagemaakt stukje Supabase.
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const SUPABASE = `
  create role anon; create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  -- Het ruimste geval: alles standaard toegankelijk. Dan moet het schema zelf beschermen.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`
const ANNA = '00000000-0000-0000-0000-00000000000a'
const BRAM = '00000000-0000-0000-0000-00000000000b'
const db = new PGlite()

const register = (id, username, code) =>
  db.query('insert into auth.users values ($1, $2)', [
    id,
    { username, display_name: username, invite_code: code },
  ])

/** Voert een opdracht uit als een bezoeker of ingelogde gebruiker. */
async function as(role, uid, sql) {
  await db.exec(`set app.uid = '${uid}'; set role ${role};`)
  try {
    return (await db.query(sql)).rows
  } finally {
    await db.exec('reset role; reset app.uid;')
  }
}

beforeAll(async () => {
  await db.exec(SUPABASE)
  await db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  await db.exec("insert into public.invites values ('testcode-123456', 2)")
  await register(ANNA, 'anna', 'testcode-123456')
}, 60_000)

describe('registreren', () => {
  it('weigert zonder geldige code en laat dan niets achter', async () => {
    await expect(register(BRAM, 'bram', 'verkeerd')).rejects.toThrow(/uitnodigingscode/)
    expect((await db.query('select * from auth.users')).rows).toHaveLength(1)
  })

  it('weigert een bezette of ongeldige gebruikersnaam zonder de code te verbruiken', async () => {
    await expect(register(BRAM, 'anna', 'testcode-123456')).rejects.toThrow()
    await expect(register(BRAM, 'B!', 'testcode-123456')).rejects.toThrow()
    expect((await db.query('select uses_left from public.invites')).rows[0].uses_left).toBe(1)
  })

  it('vertelt vooraf wat er mis is', async () => {
    const check = async (code, name) =>
      (await as('anon', '', `select public.check_signup('${code}', '${name}') as r`))[0].r
    expect(await check('verkeerd', 'anna')).toBe('bad_invite')
    expect(await check('testcode-123456', 'anna')).toBe('username_taken')
    expect(await check('testcode-123456', 'bram')).toBe('ok')
  })

  it('houdt op als de code op is', async () => {
    await register(BRAM, 'bram', 'testcode-123456')
    await expect(register('00000000-0000-0000-0000-00000000000c', 'cas', 'testcode-123456')).rejects.toThrow()
  })
})

describe('toegang', () => {
  it('laat een bezoeker niets lezen', async () => {
    await expect(as('anon', '', 'select * from public.profiles')).rejects.toThrow(/permission denied/)
    await expect(as('anon', '', 'select * from public.invites')).rejects.toThrow(/permission denied/)
    await expect(as('anon', '', 'select public.delete_account()')).rejects.toThrow(/permission denied/)
  })

  it('laat een gebruiker alleen het eigen profiel zien', async () => {
    const rows = await as('authenticated', ANNA, 'select username from public.profiles')
    expect(rows).toEqual([{ username: 'anna' }])
    await expect(as('authenticated', ANNA, 'select * from public.invites')).rejects.toThrow(/permission denied/)
  })

  it('laat niemand andermans profiel of een gebruikersnaam wijzigen', async () => {
    await as('authenticated', ANNA, `update public.profiles set display_name = 'gehackt' where id = '${BRAM}'`)
    expect((await db.query(`select display_name from public.profiles where id = '${BRAM}'`)).rows[0]).toEqual({
      display_name: 'bram',
    })
    await expect(as('authenticated', ANNA, "update public.profiles set username = 'baas'")).rejects.toThrow(
      /permission denied/,
    )
  })

  it('verwijdert alleen het eigen account, met profiel', async () => {
    await as('authenticated', BRAM, 'select public.delete_account()')
    expect((await db.query('select username from public.profiles')).rows).toEqual([{ username: 'anna' }])
  })
})
