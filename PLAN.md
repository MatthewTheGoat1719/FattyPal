# FattyPal: plan

Status: akkoord op 2026-12-13. Fase 0-3 klaar, fase 4 (barcode) gebouwd (wacht op controle).

## Techniek
| Onderdeel | Keuze |
|---|---|
| Taal en schermen | TypeScript, React, Vite |
| Opslag op de telefoon | IndexedDB (via Dexie) |
| Werkt zonder internet | PWA met service worker |
| Barcode | cameraleesbibliotheek (ZXing); in fase 4 op je iPhone getest |
| Tests | Vitest |
| Online zetten | Cloudflare Workers, alleen statische bestanden (gratis), vanuit een openbare repository op GitHub |

Er zijn geen accounts en er is geen eigen server. Iedereen die de link opent
heeft een eigen dagboek op de eigen telefoon. Wie de link heeft, kan de app
openen, maar ziet jouw gegevens niet.

## Datamodel

**Voedingswaarde**: per voedingsstof `bedrag` en `volledig`. Ontbreekt de
voedingsstof, dan is de waarde onbekend. Een echte 0 wordt als 0 opgeslagen.

**Product**: naam, merk, barcode, bron (NEVO / Open Food Facts / eigen), versie
of ophaaldatum, basis (per 100 g of 100 ml), dichtheid (optioneel), staat (rauw /
bereid / n.v.t.), voedingswaarden, porties (naam + gram of ml), favoriet.
Corrigeren van een NEVO- of Open Food Facts-product maakt een eigen kopie.

**Recept**: naam, ingrediënten (kopie van de waarden + gram), eindgewicht, aantal
porties. Is een ingrediëntwaarde onbekend, dan is die receptwaarde onvolledig.

**Logregel**: datum, maaltijd, productnaam, bron, hoeveelheid, eenheid,
omgerekende gram/ml, **kopie van de voedingswaarden van dat moment**.

**Doel**: per voedingsstof een streefwaarde, minimum of maximum.

**Dagtotaal** (berekend, niet opgeslagen): som van de bekende waarden plus het
aantal regels met een onbekende waarde. Voorbeeld: "minstens 42 g eiwit,
1 product onbekend".

## Schermen
1. **Vandaag**: totalen naast doelen, vier maaltijden, vorige/volgende dag,
   "kopieer van gisteren".
2. **Dagdetails**: alle voedingsstoffen, met welke producten onbekend zijn.
3. **Toevoegen**: zoeken, scannen, recent, favorieten.
4. **Hoeveelheid**: gram/ml of portie, met direct de berekende waarden.
5. **Product**: bekijken, etiket overtypen, corrigeren.
6. **Recepten**: lijst en bewerken.
7. **Instellingen**: doelen, back-up, bronvermelding.

## Fases
Elke fase eindigt met een geslaagde build, geslaagde tests, een commit en een
controlelijst voor je iPhone.

| Fase | Inhoud | Jij controleert |
|---|---|---|
| 0 | Lege app online | Staat het icoon op je beginscherm en opent hij ook zonder internet? |
| 1 | Rekenkern, eigen producten invoeren | Etiket overtypen, komma's, onbekende waarden |
| 2 | Loggen, dagoverzicht, doelen | Een dag invullen en narekenen |
| 3 | NEVO zoeken | Een paar producten vergelijken met NEVO-online |
| 4 | Barcode en Open Food Facts | Scannen van producten uit je keuken |
| 5 | Recepten | Een recept dat je echt maakt |
| 6 | Favorieten, recent, maaltijd kopiëren | Ontbijt van gisteren herhalen |
| 7 | Back-up, afwerking, delen | Back-up terugzetten; een bekende laat installeren |

## Voorstel: back-up al in versie 1
Een webapp bewaart alles in de opslag van de browser. Verwijder je de app of
wist iOS die opslag, dan is je dagboek weg. Daarom: een knop die alles als
bestand opslaat en weer terugzet (fase 7). Gebruik je de app eerder echt, dan
schuif ik dit naar fase 2.

## Wat jij zelf doet
- Fase 0: een gratis GitHub-account en Cloudflare-account maken, en Git koppelen.
  Ik geef per scherm de stappen.
- Fase 3: NEVO downloaden bij RIVM en zelf de voorwaarden accepteren.
- Elke fase: testen op je iPhone.

## Nog na te gaan
- Huidige NEVO-versie en bestandsindeling (fase 3).
- Huidige regels van de Open Food Facts API (fase 4).
- Barcodescannen op jouw iPhone vanaf het beginscherm (fase 4).
