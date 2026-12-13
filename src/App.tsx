import { formatNumber } from './lib/number'

export function App() {
  return (
    <main>
      <h1>FattyPal</h1>
      <section className="card">
        <h2>De app staat klaar</h2>
        <p>Dit is de lege basis. Eten invoeren komt in de volgende stappen.</p>
        <p className="muted">Controle komma-getal: {formatNumber(12.5)} g</p>
      </section>
      <p className="muted">Versie {__APP_VERSION__}</p>
    </main>
  )
}
