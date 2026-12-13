import { readLabel, type Env } from './label'

/** De app zelf zijn gewone bestanden; alleen /api/ komt hier langs. */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname === '/api/label') return readLabel(request, env)
    return new Response('Niet gevonden', { status: 404 })
  },
}
