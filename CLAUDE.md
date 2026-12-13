# FattyPal

Voedingsdagboek als webapp (PWA), voor eigen gebruik en een persoonlijke kring.
Gratis: geen betaalde diensten, geen Mac.

## Gebruiker
- Een beetje programmeerervaring, geen met Xcode, Swift of git; leg elke handeling die zij
  zelf moeten doen stap voor stap uit, in het Nederlands.
- Werkt op Windows 11. Telefoon: iPhone 17 Pro, iOS 27.2.1.
- Weegt op de halve gram nauwkeurig.

## Besluiten (2026-12-13)
- Webapp in plaats van native iOS (geen Mac, geen Developer Program). De eis
  "Swift, SwiftUI, SwiftData" is daarmee vervallen; Apple Gezondheid kan niet.
- Rauw en bereid zijn aparte producten; geen automatische omrekenfactoren.
- Dranken blijven per 100 ml; naar gram alleen bij bekende dichtheid.
- Doelen: elke dag dezelfde.
- Toon alle voedingsstoffen die de bron levert; voor elk kan een doel worden
  ingesteld.
- Stijl: simpel, modern, overzichtelijk.
- Git, met een openbare repository op GitHub (keuze van de gebruiker, ook met
  de NEVO-gegevens). Online via Cloudflare Workers; een push zet de app live.

- Versie 2: accounts en vrienden met Supabase (gratis, regio EU), akkoord op
  2026-12-13; zie PLAN.md. De app blijft zonder account en zonder internet werken.
  Alle toegang via row level security (supabase/schema.sql, getest met PGlite).
  In de openbare repository nooit geheime sleutels of uitnodigingscodes.

- Versie 1.2: zwart met rood (ook logo en iconen), toevoegen in een venster met
  glas-effect. Account is alleen gebruikersnaam en wachtwoord (geen e-mail), met
  uitnodigingscode; de gebruikersnaam is de naam die vrienden zien.
- Alleen de maker (profiles.is_admin, door de gebruiker zelf in SQL gezet) plaatst
  een tekst of foto per dag, voor iedereen of voor gekozen personen.

- Versie 1.5: dagboek delen staat standaard uit (ook doelen). Het toestel blijft de
  bron; alleen logregels en doelen gaan omhoog, niet producten of recepten. Een
  toestel wist online alleen wat het zelf plaatste. Terughalen op een nieuw
  toestel gaat via de back-up, niet via de server.

- Versie 1.6: navigatie heeft Account (in plaats van Meer): doelen bovenaan, dan
  gewicht (met grafiek), basisgegevens, inloggen (naam en wachtwoord wijzigen),
  wie het dagboek ziet (alle vrienden of gekozen personen), back-up. Gewicht en
  basisgegevens blijven op het toestel en worden niet gedeeld.

- Versie 1.7: stijl is zwart met rood en wit (witte dagkaart, witte zoekbalk en
  keuzes). Eerder gegeten producten staan bij zoeken hoger en krijgen een klokje.
  De voedingsdatabase niet vervangen zonder uitdrukkelijke bevestiging.

- Versie 1.8: doelen delen staat los van dagboek delen. Eigen producten en
  recepten gaan naar de gezamenlijke lijst (standaard aan, uit te zetten), te
  gebruiken door iedereen met een account, met de naam van de maker. Kaarten zijn
  wit op een zwarte achtergrond. Vervangt de regel van 1.5 dat producten en
  recepten niet omhoog gaan.

## Kernfuncties (versie 1)
1. Eten loggen per maaltijd (ontbijt, lunch, diner, tussendoor) in gram of ml.
   Porties ("1 snee") mogen, maar worden altijd omgerekend naar gram (of ml).
2. Barcode scannen met de camera; gegevens via de Open Food Facts API.
3. Zoeken in NEVO (onbewerkte producten).
4. Zelf producten toevoegen en corrigeren door het etiket over te typen.
5. Recepten: ingrediënten in gram, gewicht eindresultaat, waarden per 100 g en
   per portie.
6. Dagoverzicht: kcal, eiwit, koolhydraten, suikers, vet, verzadigd vet, vezels,
   zout naast eigen doelen; micronutriënten indien betrouwbaar beschikbaar.
7. Snel herhalen: favorieten, recent gegeten, maaltijd van gisteren kopiëren.

## Nauwkeurigheid (belangrijkste eis)
- Onbekende voedingswaarde is "onbekend", nooit 0: bij het product en in de
  uitklap per maaltijd. In de dagtotalen telt hij niet mee en wordt hij niet
  gemarkeerd (keuze van de gebruiker, versie 1.4).
- Elk product toont zijn bron: NEVO, Open Food Facts of eigen invoer.
- Onderscheid tussen rauw en bereid gewicht.
- Elke logregel bewaart de waarden van dat moment; latere productwijzigingen
  veranderen de geschiedenis niet.
- Unit tests voor alle berekeningen en omrekeningen.
- Rond alleen af bij het tonen, niet bij opslaan of rekenen.
- Interface in het Nederlands, komma als decimaalteken (invoer: komma en punt).

## NEVO-voorwaarden (versie 2025/9.0)
- Gegevens niet wijzigen. Een correctie wordt een nieuw product "eigen invoer".
- Verplichte vermelding: "Gebaseerd op gegevens van NEVO-online versie 2025/9.0,
  RIVM, Bilthoven en andere bronnen."
- Gebruikers niet laten betalen. Bij een nieuwe versie overstappen.
- De gebruiker downloadt zelf en accepteert zelf de voorwaarden.
- Bron: https://www.rivm.nl/sites/default/files/2025-11/Conditions-of-use-NEVO-online-2025-dataset.pdf

## Later (niet bouwen, wel rekening mee houden)
Week- en maandgrafieken van voeding, export naar CSV. Back-up: zie PLAN.md.

## Werkwijze
- Bij onduidelijkheid eerst vragen.
- Niet bouwen voordat PLAN.md is goedgekeurd.
- Kleine stappen. Na elke stap werkt de app: draai build en tests en zeg wat op
  de telefoon gecontroleerd moet worden.
- Commit na elke werkende stap.

## NEVO bijwerken
`node scripts/nevo-import.mjs <pad naar NEVO-CSV>` maakt `public/nevo.json`. Pas daarna
de versie in `src/domain/nevo.ts` (NEVO_REFERENCE) en de tests aan.
Zout wordt in de app uit natrium berekend; NEVO levert geen zout.
Vitamine A = retinolequivalenten (VITA_RE), zoals op EU-etiketten.
