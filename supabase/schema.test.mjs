// Draait het schema in een echte Postgres (PGlite), met een nagemaakt stukje Supabase.
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const SUPABASE = `
  create role anon; create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key, email text unique, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  -- Het ruimste geval: alles standaard toegankelijk. Dan moet het schema zelf beschermen.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`
const id = (n) => `00000000-0000-0000-0000-00000000000${n}`
const [ANNA, BRAM, CAS, DIRK] = [id('a'), id('b'), id('c'), id('d')]
const db = new PGlite()
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')

const register = (uid, username, code, email = `${username.toLowerCase()}@fattypal.mwpporkoros.workers.dev`) =>
  db.query('insert into auth.users values ($1, $2, $3)', [uid, email, { username, invite_code: code }])

/** Voert een opdracht uit als een bezoeker of ingelogde gebruiker. */
async function as(role, uid, sql) {
  await db.exec(`set app.uid = '${uid}'; set role ${role};`)
  try {
    return (await db.query(sql)).rows
  } finally {
    await db.exec('reset role; reset app.uid;')
  }
}
const user = (uid, sql) => as('authenticated', uid, sql)

beforeAll(async () => {
  await db.exec(SUPABASE)
  await db.exec(schema)
  // Nog eens uitvoeren moet kunnen.
  await db.exec(schema)
  await db.exec("insert into public.invites values ('testcode-123456', 3)")
  await register(ANNA, 'Anna', 'testcode-123456')
}, 60_000)

describe('registreren', () => {
  it('weigert zonder geldige code en laat dan niets achter', async () => {
    await expect(register(BRAM, 'bram', 'verkeerd')).rejects.toThrow(/uitnodigingscode/)
    expect((await db.query('select * from auth.users')).rows).toHaveLength(1)
  })

  it('weigert een bezette, ongeldige of niet bij het adres passende naam', async () => {
    await expect(register(BRAM, 'ANNA', 'testcode-123456', 'x@y.nl')).rejects.toThrow()
    await expect(register(BRAM, 'b!', 'testcode-123456')).rejects.toThrow()
    await expect(register(BRAM, 'bram', 'testcode-123456', 'anders@example.com')).rejects.toThrow()
    expect((await db.query('select uses_left from public.invites')).rows[0].uses_left).toBe(2)
  })

  it('vertelt vooraf wat er mis is', async () => {
    const check = async (code, name) => (await as('anon', '', `select public.check_signup('${code}', '${name}') as r`))[0].r
    expect(await check('verkeerd', 'anna')).toBe('bad_invite')
    expect(await check('testcode-123456', 'anna')).toBe('username_taken')
    expect(await check('testcode-123456', 'bram')).toBe('ok')
  })

  it('houdt op als de code op is', async () => {
    await register(BRAM, 'bram', 'testcode-123456')
    await register(CAS, 'cas', 'testcode-123456')
    await expect(register(DIRK, 'dirk', 'testcode-123456')).rejects.toThrow()
  })
})

describe('toegang', () => {
  it('laat een bezoeker niets lezen', async () => {
    for (const table of ['profiles', 'invites', 'friendships', 'posts', 'post_recipients']) {
      await expect(as('anon', '', `select * from public.${table}`)).rejects.toThrow(/permission denied/)
    }
    await expect(as('anon', '', "select public.request_friend('anna')")).rejects.toThrow(/permission denied/)
  })

  it('laat een vreemde alleen het eigen profiel zien', async () => {
    expect(await user(BRAM, 'select username from public.profiles')).toEqual([{ username: 'bram' }])
  })

  it('laat niemand zichzelf maker maken', async () => {
    await expect(user(BRAM, 'update public.profiles set is_admin = true')).rejects.toThrow(/permission denied/)
  })
})

describe('vrienden', () => {
  const ask = async (uid, name) => (await user(uid, `select public.request_friend('${name}') as r`))[0].r

  it('stuurt een verzoek dat alleen de ontvanger kan accepteren', async () => {
    expect(await ask(BRAM, 'niemand')).toBe('not_found')
    expect(await ask(BRAM, 'BRAM')).toBe('self')
    expect(await ask(BRAM, 'anna')).toBe('sent')
    expect(await ask(BRAM, 'anna')).toBe('already')
    await user(BRAM, "update public.friendships set status = 'accepted'")
    expect(await user(ANNA, 'select status from public.friendships')).toEqual([{ status: 'pending' }])
    expect(await user(CAS, 'select * from public.friendships')).toEqual([])
    await user(ANNA, "update public.friendships set status = 'accepted'")
    expect(await user(BRAM, 'select username from public.profiles order by username')).toEqual([
      { username: 'Anna' },
      { username: 'bram' },
    ])
  })

  it('ziet een verzoek terug van de ander als ja', async () => {
    expect(await ask(CAS, 'bram')).toBe('sent')
    expect(await ask(BRAM, 'cas')).toBe('accepted')
  })
})

describe('dagberichten', () => {
  const post = (uid, body, recipients) =>
    user(uid, `select public.create_post('2026-12-13', '${body}', null, ${recipients})`)
  const read = async (uid) => (await user(uid, 'select body from public.posts order by body')).map((r) => r.body)

  beforeAll(async () => {
    await db.exec(`update public.profiles set is_admin = true where id = '${ANNA}'`)
    await post(ANNA, 'voor iedereen', 'null')
    await post(ANNA, 'voor bram', `array['${BRAM}']::uuid[]`)
  })

  it('alleen de maker kan plaatsen en verwijderen', async () => {
    await expect(post(BRAM, 'nep', 'null')).rejects.toThrow(/row-level security/)
    await user(BRAM, 'delete from public.posts')
    expect(await read(ANNA)).toHaveLength(2)
  })

  it('toont een gericht bericht alleen aan de gekozen persoon', async () => {
    expect(await read(BRAM)).toEqual(['voor bram', 'voor iedereen'])
    expect(await read(CAS)).toEqual(['voor iedereen'])
    expect(await user(CAS, 'select * from public.post_recipients')).toEqual([])
  })

  it('verdwijnt niet mee met het account van een ontvanger', async () => {
    await user(BRAM, 'select public.delete_account()')
    expect(await read(ANNA)).toHaveLength(2)
    expect((await db.query('select * from public.post_recipients')).rows).toEqual([])
    expect(await user(ANNA, 'select * from public.friendships')).toEqual([])
  })
})
