// Kleine lezer voor het eerste werkblad van een .xlsx-bestand (alleen lezen).
import { inflateRawSync } from 'node:zlib'

function zipEntries(buf) {
  let end = buf.length - 22
  while (buf.readUInt32LE(end) !== 0x06054b50) end--
  let p = buf.readUInt32LE(end + 16)
  const out = {}
  for (let i = 0; i < buf.readUInt16LE(end + 10); i++) {
    const method = buf.readUInt16LE(p + 10)
    const size = buf.readUInt32LE(p + 20)
    const n = buf.readUInt16LE(p + 28)
    const e = buf.readUInt16LE(p + 30)
    const c = buf.readUInt16LE(p + 32)
    const local = buf.readUInt32LE(p + 42)
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
    out[buf.toString('utf8', p + 46, p + 46 + n)] = () => {
      const raw = buf.subarray(start, start + size)
      return (method ? inflateRawSync(raw) : raw).toString('utf8')
    }
    p += 46 + n + e + c
  }
  return out
}

const unescape = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&')

const column = (ref) => [...ref.match(/^[A-Z]+/)[0]].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1

export function readRows(buf) {
  const files = zipEntries(buf)
  const texts = (xml) => unescape([...xml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join(''))
  const shared = files['xl/sharedStrings.xml']
    ? [...files['xl/sharedStrings.xml']().matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => texts(m[1]))
    : []
  const sheet = Object.keys(files).filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort()[0]
  return [...files[sheet]().matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((r) => {
    const row = []
    for (const [, ref, attrs, inner = ''] of r[1].matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const value = inner.match(/<v>([\s\S]*?)<\/v>/)?.[1]
      if (/t="s"/.test(attrs)) row[column(ref)] = shared[Number(value)]
      else if (value !== undefined) row[column(ref)] = unescape(value)
      else if (inner.includes('<t')) row[column(ref)] = texts(inner)
    }
    return row
  })
}
