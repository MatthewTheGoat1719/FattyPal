import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Failed } from './Empty'
import { Skeleton } from './Skeleton'
import { StartShell } from './StartShell'

const count = (html: string, text: string) => html.split(text).length - 1

describe('laadvlakken', () => {
  it('toont evenveel rijen als gevraagd', () => {
    expect(count(renderToStaticMarkup(createElement(Skeleton, { kind: 'foods', rows: 5 })), 'bone tile')).toBe(5)
    expect(count(renderToStaticMarkup(createElement(Skeleton, { kind: 'people', rows: 2 })), 'bone round')).toBe(2)
  })
  it('zegt tegen een schermlezer dat er iets laadt', () => {
    const html = renderToStaticMarkup(createElement(Skeleton, { label: 'Winkelproducten laden…' }))
    expect(html).toContain('role="status"')
    expect(html).toContain('aria-label="Winkelproducten laden…"')
  })
  it('laat bij het opstarten het dagscherm zien, zonder getallen die nog niet bekend zijn', () => {
    const html = renderToStaticMarkup(createElement(StartShell))
    expect(html).toContain('daybones now')
    // Een onbekende waarde is nooit 0, ook niet tijdens het laden.
    expect(html.replace(/<[^>]*>/g, '')).not.toMatch(/\d/)
  })
  it('geeft bij mislukt laden de reden en een knop', () => {
    const html = renderToStaticMarkup(createElement(Failed, { reason: 'Geen verbinding.', onRetry: () => {} }))
    expect(html).toContain('role="alert"')
    expect(html).toContain('Geen verbinding.')
    expect(html).toContain('Probeer opnieuw')
  })
})
