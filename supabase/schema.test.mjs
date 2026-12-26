// Draait het schema in een echte Postgres (PGlite), met een nagemaakt stukje Supabase.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const SUPABASE = `
  create role anon; create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key, email text unique, raw_user_meta_data jsonb);
  create table auth.identities (user_id uuid, provider text, identity_data jsonb);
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
const SECRET = 'geheim-voor-de-test'
// De vingerafdruk van de echte sleutel vervangen door die van de test.
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8').replace(/'[0-9a-f]{64}'/, `'${createHash('sha256').update(SECRET).digest('hex')}'`)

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

describe('gedeeld dagboek', () => {
  const add = (uid, entry) =>
    user(uid, `insert into public.entries (id, date, data) values ('${entry}', '2026-12-13', '{}')`)
  const seen = async (uid, owner) =>
    (await user(uid, `select id from public.entries where user_id = '${owner}'`)).map((r) => r.id)
  const goalsSeen = async (uid, owner) =>
    (await user(uid, `select * from public.shared_goals where user_id = '${owner}'`)).length
  const share = (uid, column, on) => user(uid, `update public.profiles set ${column} = ${on} where id = '${uid}'`)
  const [EVA, FEM, GUUS] = [id('e'), id('f'), id('1')]

  beforeAll(async () => {
    await db.exec("update public.invites set uses_left = 3")
    await register(EVA, 'eva', 'testcode-123456')
    await register(FEM, 'fem', 'testcode-123456')
    await register(GUUS, 'guus', 'testcode-123456')
    await user(EVA, "select public.request_friend('fem')")
    await user(FEM, "select public.request_friend('eva')")
    // Guus vraagt alleen; Eva heeft niet geaccepteerd.
    await user(GUUS, "select public.request_friend('eva')")
  })

  it('staat standaard uit en dan gaat er niets online', async () => {
    await expect(add(EVA, 'een')).rejects.toThrow(/row-level security/)
  })

  it('is alleen voor geaccepteerde vrienden te lezen', async () => {
    await share(EVA, 'share_diary', true)
    await add(EVA, 'een')
    expect(await seen(FEM, EVA)).toEqual(['een'])
    expect(await seen(GUUS, EVA)).toEqual([])
    await expect(as('anon', '', 'select * from public.entries')).rejects.toThrow(/permission denied/)
  })

  it('kan niet door een ander worden aangepast of nagemaakt', async () => {
    await user(FEM, 'delete from public.entries')
    await share(FEM, 'share_diary', true)
    await expect(
      user(FEM, `insert into public.entries (user_id, id, date, data) values ('${EVA}', 'nep', '2026-12-13', '{}')`),
    ).rejects.toThrow(/row-level security/)
    await user(FEM, `update public.profiles set share_diary = false where id = '${EVA}'`)
    expect(await seen(FEM, EVA)).toEqual(['een'])
  })

  it('toont doelen alleen als die ook gedeeld worden', async () => {
    await user(EVA, "insert into public.shared_goals (data) values ('[]')")
    expect(await goalsSeen(FEM, EVA)).toBe(0)
    await share(EVA, 'share_goals', true)
    expect(await goalsSeen(FEM, EVA)).toBe(1)
    expect(await goalsSeen(GUUS, EVA)).toBe(0)
  })

  it('is direct onzichtbaar na uitzetten, doelen los daarvan', async () => {
    await share(EVA, 'share_diary', false)
    expect(await seen(FEM, EVA)).toEqual([])
    expect(await goalsSeen(FEM, EVA)).toBe(1)
    await share(EVA, 'share_goals', false)
    expect(await goalsSeen(FEM, EVA)).toBe(0)
  })
})

describe('kiezen wie kijkt, en naam wijzigen', () => {
  const [HUB, IDA, JAN] = [id('2'), id('3'), id('4')]
  const seen = async (uid) => (await user(uid, `select id from public.entries where user_id = '${HUB}'`)).length

  beforeAll(async () => {
    await db.exec('update public.invites set uses_left = 3')
    await register(HUB, 'hub', 'testcode-123456')
    await register(IDA, 'ida', 'testcode-123456')
    await register(JAN, 'jan', 'testcode-123456')
    for (const [friend, name] of [[IDA, 'ida'], [JAN, 'jan']]) {
      await user(HUB, `select public.request_friend('${name}')`)
      await user(friend, "select public.request_friend('hub')")
    }
    await user(HUB, `update public.profiles set share_diary = true where id = '${HUB}'`)
    await user(HUB, "insert into public.entries (id, date, data) values ('x', '2026-12-13', '{}')")
    await db.query('insert into auth.identities values ($1, $2, $3)', [HUB, 'email', { email: 'hub@oud' }])
  })

  it('toont bij "alleen deze vrienden" niets aan de anderen', async () => {
    await user(HUB, `update public.profiles set share_all = false where id = '${HUB}'`)
    expect([await seen(IDA), await seen(JAN)]).toEqual([0, 0])
    await user(HUB, `insert into public.diary_viewers (viewer) values ('${IDA}')`)
    expect([await seen(IDA), await seen(JAN)]).toEqual([1, 0])
  })

  it('laat niemand zichzelf als kijker toevoegen', async () => {
    await expect(
      user(JAN, `insert into public.diary_viewers (owner, viewer) values ('${HUB}', '${JAN}')`),
    ).rejects.toThrow(/row-level security/)
    expect(await user(JAN, 'select * from public.diary_viewers')).toEqual([])
  })

  it('wijzigt naam en inlognaam samen, zonder een bezette naam te nemen', async () => {
    const rename = async (uid, name) => (await user(uid, `select public.rename_account('${name}') as r`))[0].r
    expect(await rename(HUB, 'IDA')).toBe('username_taken')
    expect(await rename(HUB, 'a b')).toBe('invalid')
    expect(await rename(HUB, 'Hubert')).toBe('ok')
    const row = (await db.query(`select email from auth.users where id = '${HUB}'`)).rows[0]
    expect(row.email).toBe('hubert@fattypal.mwpporkoros.workers.dev')
    expect((await db.query('select identity_data from auth.identities')).rows[0].identity_data.email).toBe(row.email)
    expect((await db.query(`select username from public.profiles where id = '${HUB}'`)).rows[0].username).toBe('Hubert')
  })
})

describe('doelen los delen en gedeelde producten', () => {
  const [KIM, LEX, MAX] = [id('5'), id('6'), id('7')]
  const goalsSeen = async (uid) => (await user(uid, `select data from public.shared_goals where user_id = '${KIM}'`)).length
  const foods = async (uid) => (await user(uid, 'select * from public.shared_foods()')).map((r) => [r.id, r.username])

  beforeAll(async () => {
    await db.exec('update public.invites set uses_left = 3')
    await register(KIM, 'kim', 'testcode-123456')
    await register(LEX, 'lex', 'testcode-123456')
    await register(MAX, 'max', 'testcode-123456')
    await user(KIM, "select public.request_friend('lex')")
    await user(LEX, "select public.request_friend('kim')")
    await user(KIM, "insert into public.shared_goals (data) values ('[]')")
  })

  it('deelt doelen ook zonder het dagboek, alleen met vrienden', async () => {
    expect(await goalsSeen(LEX)).toBe(0)
    await user(KIM, `update public.profiles set share_goals = true where id = '${KIM}'`)
    expect([await goalsSeen(LEX), await goalsSeen(MAX)]).toEqual([1, 0])
    expect((await user(LEX, `select public.can_view('${KIM}') as v`))[0].v).toBe(false)
    await user(KIM, `update public.profiles set share_all = false where id = '${KIM}'`)
    expect(await goalsSeen(LEX)).toBe(0)
  })

  it('toont producten met naam aan alle anderen, ook zonder vriendschap', async () => {
    await user(KIM, `insert into public.foods (id, data) values ('p1', '{}')`)
    expect(await foods(MAX)).toEqual([['p1', 'kim']])
    expect(await foods(KIM)).toEqual([])
    expect(await user(MAX, 'select * from public.foods')).toEqual([])
    await expect(user(MAX, `insert into public.foods (owner, id, data) values ('${KIM}', 'p2', '{}')`)).rejects.toThrow(
      /row-level security/,
    )
  })

  it('verbergt de producten zodra delen uit staat', async () => {
    await user(KIM, `update public.profiles set share_foods = false where id = '${KIM}'`)
    expect(await foods(MAX)).toEqual([])
    await expect(user(KIM, `insert into public.foods (id, data) values ('p3', '{}')`)).rejects.toThrow(/row-level security/)
  })
})

describe('profielfoto en tekstje', () => {
  const EVA = id('8')
  const FLIP = id('9')
  const photo = 'data:image/jpeg;base64,AAAA'
  const seen = async (uid) => (await user(uid, `select * from public.cards where user_id = '${EVA}'`)).length

  beforeAll(async () => {
    await db.exec("insert into public.invites values ('kaartcode-123456', 2)")
    await register(EVA, 'profiel_g', 'kaartcode-123456')
    await register(FLIP, 'profiel_h', 'kaartcode-123456')
    await user(EVA, `insert into public.cards (photo, bio) values ('${photo}', 'hoi')`)
  })

  it('is voor vreemden onzichtbaar, ook voor wie zelf een verzoek stuurt', async () => {
    expect(await seen(EVA)).toBe(1)
    expect(await seen(FLIP)).toBe(0)
    await user(FLIP, "select public.request_friend('profiel_g')")
    expect(await seen(FLIP)).toBe(0)
    await expect(as('anon', '', 'select * from public.cards')).rejects.toThrow(/permission denied/)
  })

  it('is voor de ontvanger van een verzoek en voor vrienden zichtbaar', async () => {
    await user(FLIP, `insert into public.cards (bio) values ('flip')`)
    expect(await user(EVA, `select bio from public.cards where user_id = '${FLIP}'`)).toEqual([{ bio: 'flip' }])
    await user(EVA, `update public.friendships set status = 'accepted' where requester = '${FLIP}'`)
    expect(await seen(FLIP)).toBe(1)
  })

  it('kan niet door een ander worden gewijzigd, nagemaakt of gewist', async () => {
    await user(FLIP, `update public.cards set bio = 'gekaapt' where user_id = '${EVA}'`)
    await user(FLIP, `delete from public.cards where user_id = '${EVA}'`)
    expect(await user(EVA, `select bio from public.cards where user_id = '${EVA}'`)).toEqual([{ bio: 'hoi' }])
    await expect(user(FLIP, `insert into public.cards (user_id, bio) values ('${BRAM}', 'nep')`)).rejects.toThrow(/row-level security/)
  })

  it('weigert iets anders dan een kleine JPEG', async () => {
    await expect(user(EVA, `update public.cards set photo = 'https://example.com/a.jpg'`)).rejects.toThrow()
    await expect(user(EVA, `update public.cards set photo = 'data:image/jpeg;base64,' || repeat('A', 160000)`)).rejects.toThrow()
  })
})

describe('beheerder ziet de andere accounts', () => {
  const [BAAS, KLANT, MAAT] = ['1', '2', '3'].map((n) => `00000000-0000-0000-0001-00000000000${n}`)
  const names = async (uid) => (await user(uid, 'select username from public.other_users()')).map((r) => r.username)

  beforeAll(async () => {
    await db.exec("insert into public.invites values ('beheercode-123456', 3)")
    await register(BAAS, 'baas', 'beheercode-123456')
    await register(KLANT, 'klant', 'beheercode-123456')
    await register(MAAT, 'maat', 'beheercode-123456')
    await db.exec(`update public.profiles set is_admin = true where id = '${BAAS}'`)
  })

  it('geeft een gewone gebruiker niets', async () => {
    expect(await names(KLANT)).toEqual([])
  })

  it('geeft de beheerder iedereen die nog geen vriend is, zonder zichzelf', async () => {
    const all = await names(BAAS)
    expect(all).toContain('klant')
    expect(all).toContain('maat')
    expect(all).not.toContain('baas')
    await user(BAAS, "select public.request_friend('maat')")
    expect(await names(BAAS)).not.toContain('maat')
  })

  it('is niet zelf aan te zetten', async () => {
    await expect(user(KLANT, `update public.profiles set is_admin = true where id = '${KLANT}'`)).rejects.toThrow()
  })
})

describe('water, koffie en reacties', () => {
  const [EVA, FLO, GIJS] = ['1', '2', '3'].map((n) => `00000000-0000-0000-0002-00000000000${n}`)
  const day = '2026-12-14'
  const drink = (uid, id) =>
    user(uid, `insert into public.drinks (id, date, data) values ('${id}', '${day}', '{}') returning id`)
  const react = (author, owner, body = 'lekker') =>
    user(author, `insert into public.reactions (owner, date, thumb, body) values ('${owner}', '${day}', true, '${body}')`)
  const count = async (uid, table) => (await user(uid, `select * from public.${table}`)).length

  beforeAll(async () => {
    await db.exec("insert into public.invites values ('drinkcode-123456', 3)")
    await register(EVA, 'drink_eva', 'drinkcode-123456')
    await register(FLO, 'drink_flo', 'drinkcode-123456')
    await register(GIJS, 'drink_gijs', 'drinkcode-123456')
    await user(EVA, "select public.request_friend('drink_flo')")
    await user(FLO, "select public.request_friend('drink_eva')")
  })

  it('zet niets online zolang het dagboek niet gedeeld wordt', async () => {
    await expect(drink(EVA, 'a')).rejects.toThrow()
    await expect(react(FLO, EVA)).rejects.toThrow()
  })

  it('laat alleen een vriend het drinken zien', async () => {
    await user(EVA, `update public.profiles set share_diary = true where id = '${EVA}'`)
    await drink(EVA, 'a')
    expect(await count(FLO, 'drinks')).toBe(1)
    expect(await count(GIJS, 'drinks')).toBe(0)
  })

  it('laat alleen een vriend reageren, en alleen als zichzelf', async () => {
    await react(FLO, EVA)
    await expect(react(GIJS, EVA)).rejects.toThrow()
    await expect(react(EVA, EVA)).rejects.toThrow()
    await expect(
      user(GIJS, `insert into public.reactions (owner, date, author, thumb) values ('${EVA}', '2026-12-13', '${FLO}', true)`),
    ).rejects.toThrow()
  })

  it('toont een reactie alleen aan de eigenaar en de schrijver', async () => {
    expect(await count(EVA, 'reactions')).toBe(1)
    expect(await count(FLO, 'reactions')).toBe(1)
    expect(await count(GIJS, 'reactions')).toBe(0)
    await user(GIJS, 'delete from public.reactions')
    expect(await count(EVA, 'reactions')).toBe(1)
  })

  it('laat de eigenaar een reactie weghalen', async () => {
    await user(EVA, 'delete from public.reactions')
    expect(await count(FLO, 'reactions')).toBe(0)
  })
})

describe('eigen kopie voor al je apparaten', () => {
  const [HANS, IRIS] = ['1', '2'].map((n) => `00000000-0000-0000-0003-00000000000${n}`)
  const put = (uid, owner = uid, data = `'{"a":1}'`) =>
    user(
      uid,
      `insert into public.vault (user_id, kind, id, data, updated_at) values ('${owner}', 'entries', 'x', ${data}, '2000-01-01')
       on conflict (user_id, kind, id) do update set data = excluded.data returning updated_at`,
    )

  beforeAll(async () => {
    await db.exec("insert into public.invites values ('kopiecode-123456', 2)")
    await register(HANS, 'kopie_hans', 'kopiecode-123456')
    await register(IRIS, 'kopie_iris', 'kopiecode-123456')
    await user(HANS, "select public.request_friend('kopie_iris')")
    await user(IRIS, "select public.request_friend('kopie_hans')")
    await user(HANS, `update public.profiles set share_diary = true where id = '${HANS}'`)
  })

  it('bewaart met de tijd van de server, en onthoudt wissen', async () => {
    const [row] = await put(HANS)
    expect(row.updated_at.getFullYear()).toBeGreaterThan(2020)
    await put(HANS, HANS, 'null')
    expect((await user(HANS, 'select data from public.vault'))[0].data).toBeNull()
  })

  it('is voor niemand anders, ook niet voor een vriend met wie je deelt', async () => {
    expect(await user(IRIS, 'select * from public.vault')).toHaveLength(0)
    await expect(put(IRIS, HANS)).rejects.toThrow()
    await user(IRIS, 'delete from public.vault')
    expect(await user(HANS, 'select * from public.vault')).toHaveLength(1)
    await expect(as('anon', '', 'select * from public.vault')).rejects.toThrow(/permission denied/)
  })

  it('verdwijnt met het account', async () => {
    await user(HANS, 'select public.delete_account()')
    expect((await db.query('select * from public.vault')).rows).toHaveLength(0)
  })
})

describe('meldingen', () => {
  const [KEES, LIES, MARK] = ['1', '2', '3'].map((n) => `00000000-0000-0000-0004-00000000000${n}`)
  const KEY = 'p'.repeat(87)
  const register2 = (uid, endpoint) => user(uid, `select public.push_register('${endpoint}', '${KEY}', '${'a'.repeat(22)}')`)
  const take = () => as('anon', '', `select endpoint, title, body from public.push_take('${SECRET}')`)
  const CLOCK = "(now() at time zone 'Europe/Amsterdam')"

  beforeAll(async () => {
    await db.exec("insert into public.invites values ('meldcode-123456', 3)")
    await register(KEES, 'kees_m', 'meldcode-123456')
    await register(LIES, 'lies_m', 'meldcode-123456')
    await register(MARK, 'mark_m', 'meldcode-123456')
    await register2(KEES, 'https://web.push.apple.com/kees')
    await register2(LIES, 'https://web.push.apple.com/lies')
    await user(KEES, 'insert into public.push_settings (friends) values (true)')
  })

  it('geeft niets zonder de sleutel, en toont niemand de toestellen van een ander', async () => {
    await expect(as('anon', '', "select * from public.push_take('fout')")).rejects.toThrow(/geen toegang/)
    await expect(as('anon', '', 'select * from public.push_take(null)')).rejects.toThrow(/geen toegang/)
    await expect(as('anon', '', "select public.push_gone('fout', array['x'])")).rejects.toThrow(/geen toegang/)
    await expect(user(LIES, `select * from public.push_take('${SECRET}')`)).rejects.toThrow(/permission denied/)
    await expect(user(LIES, 'select * from public.push_queue')).rejects.toThrow(/permission denied/)
    await expect(user(LIES, `select public.push_friend('${KEES}', 'x', 'nep', 'nep')`)).rejects.toThrow(/permission denied/)
    expect(await user(LIES, 'select endpoint from public.push_devices')).toEqual([{ endpoint: 'https://web.push.apple.com/lies' }])
    expect(await user(LIES, 'select * from public.push_settings')).toHaveLength(0)
    await expect(user(LIES, `insert into public.push_settings (user_id, friends) values ('${KEES}', false)`)).rejects.toThrow()
  })

  it('meldt een verzoek, een berichtje en een duimpje, elk één keer', async () => {
    await user(LIES, "select public.request_friend('kees_m')")
    expect(await take()).toEqual([{ endpoint: 'https://web.push.apple.com/kees', title: 'Vriendschapsverzoek', body: 'lies_m wil je vriend worden.' }])
    // Lies heeft meldingen van vrienden niet aangezet.
    await user(KEES, "select public.request_friend('lies_m')")
    expect(await take()).toEqual([])

    await user(KEES, `update public.profiles set share_diary = true where id = '${KEES}'`)
    await user(LIES, `insert into public.reactions (owner, date, thumb) values ('${KEES}', '2026-12-23', true)`)
    await user(LIES, `update public.reactions set body = 'Goed bezig!' where owner = '${KEES}'`)
    const got = await take()
    expect(got.map((m) => [m.title, m.body])).toEqual([['lies_m', 'Gaf je dag een duimpje 👍'], ['Bericht van lies_m', 'Goed bezig!']])
    await user(LIES, `update public.reactions set thumb = false where owner = '${KEES}'`)
    await user(LIES, `update public.reactions set thumb = true where owner = '${KEES}'`)
    expect(await take()).toEqual([])
  })

  it('herinnert alleen op tijd, en alleen als er niets is gelogd', async () => {
    const at = (uid, meal, shift) => db.exec(`insert into public.push_settings (user_id, ${meal}) values ('${uid}', (${CLOCK} + interval '${shift}')::time)
      on conflict (user_id) do update set ${meal} = excluded.${meal}`)
    await at(KEES, 'lunch', '0')
    await at(KEES, 'dinner', '5 minutes')
    await at(KEES, 'breakfast', '-11 minutes')
    expect((await take()).map((m) => m.title)).toEqual(['Lunch'])
    expect(await take()).toEqual([])

    await user(LIES, `insert into public.vault (kind, id, data) values ('entries', 'e1', jsonb_build_object('date', ${CLOCK}::date::text, 'meal', 'lunch'))`)
    await at(LIES, 'lunch', '0')
    expect(await take()).toEqual([])
    // Gewist: dan staat er weer niets.
    await user(LIES, "update public.vault set data = null where id = 'e1'")
    expect((await take()).map((m) => m.endpoint)).toEqual(['https://web.push.apple.com/lies'])
  })

  it('meldt een bericht van de maker aan de juiste mensen, een later bericht pas dan', async () => {
    await db.exec(`update public.profiles set is_admin = true where id = '${MARK}'`)
    await user(MARK, `select public.create_post(${CLOCK}::date, 'Hoi allemaal', null, null)`)
    expect((await take()).map((m) => [m.endpoint, m.title, m.body])).toEqual([['https://web.push.apple.com/kees', 'Bericht van de maker', 'Hoi allemaal']])
    await user(MARK, `select public.create_post(${CLOCK}::date, 'Alleen Lies', null, array['${LIES}']::uuid[])`)
    await user(MARK, `select public.create_post(${CLOCK}::date + 2, 'Later', null, array['${KEES}']::uuid[])`)
    expect(await take()).toEqual([])
    expect((await db.query("select send_at > now() as later from public.push_queue where body = 'Later'")).rows).toEqual([{ later: true }])
    await user(MARK, "delete from public.posts where body = 'Later'")
    expect((await db.query("select * from public.push_queue where body = 'Later'")).rows).toHaveLength(0)
    await db.exec(`update public.profiles set is_admin = false where id = '${MARK}'`)
  })

  it('meldt een varkensdag aan vrienden, één keer, met tijd om het terug te draaien', async () => {
    const day = (shift) => `((now() at time zone 'Europe/Amsterdam')::date - ${shift})`
    const set = (uid, shift) => user(uid, `insert into public.pigs (date) values (${day(shift)}) on conflict (user_id, date) do update set date = excluded.date`)
    const later = () => db.exec("update public.push_queue set send_at = now() where sent_at is null")
    const [lies] = (await db.query('select username from public.profiles where id = $1', [LIES])).rows
    await take()

    // Teruggedraaid binnen de halve minuut: niemand merkt iets.
    await set(LIES, 0)
    expect(await take()).toEqual([])
    await user(LIES, `delete from public.pigs where date = ${day(0)}`)
    await later()
    expect(await take()).toEqual([])

    await set(LIES, 0)
    await set(LIES, 0)
    await later()
    expect(await take()).toEqual([{ endpoint: 'https://web.push.apple.com/kees', title: '🐷 Varkensalarm', body: `${lies.username} is een vet varken geweest.` }])
    // Weghalen en opnieuw zetten geeft geen tweede melding.
    await user(LIES, `delete from public.pigs where date = ${day(0)}`)
    await set(LIES, 0)
    await later()
    expect(await take()).toEqual([])

    // Een oude dag (bijvoorbeeld uit een back-up) meldt niets.
    await set(LIES, 2)
    await later()
    expect(await take()).toEqual([])
    // Los uit te zetten.
    await user(KEES, 'update public.push_settings set pigs = false')
    await set(LIES, 1)
    await later()
    expect(await take()).toEqual([])
    await user(KEES, 'update public.push_settings set pigs = true')
  })

  it('laat een varkensdag alleen aan vrienden zien, en alleen door jezelf zetten', async () => {
    expect(await user(KEES, `select user_id from public.pigs where user_id = '${LIES}'`)).toHaveLength(3)
    await expect(user(KEES, `insert into public.pigs (user_id, date) values ('${LIES}', '2026-01-01')`)).rejects.toThrow(/row-level security/)
    await user(KEES, `delete from public.pigs where user_id = '${LIES}'`)
    expect((await db.query('select * from public.pigs')).rows).toHaveLength(3)
    await expect(as('anon', '', 'select * from public.pigs')).rejects.toThrow(/permission denied/)
    await db.exec("update public.friendships set status = 'pending'")
    expect(await user(KEES, 'select * from public.pigs')).toHaveLength(0)
    await db.exec("update public.friendships set status = 'accepted'")
  })

  it('geeft een toestel aan wie er het laatst inlogt, en ruimt op', async () => {
    await register2(LIES, 'https://web.push.apple.com/kees')
    expect(await user(KEES, 'select * from public.push_devices')).toHaveLength(0)
    await user(LIES, 'select public.push_test()')
    expect((await take()).map((m) => m.title)).toEqual(['FattyPal', 'FattyPal'])
    await as('anon', '', `select public.push_gone('${SECRET}', array['https://web.push.apple.com/kees'])`)
    expect(await user(LIES, 'select * from public.push_devices')).toHaveLength(1)
    await user(LIES, 'select public.delete_account()')
    expect((await db.query('select * from public.push_devices')).rows).toHaveLength(0)
  })
})
