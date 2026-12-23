# FattyPal: plan

Status: versie 1.0 gebouwd (fase 0-8). Open: hoe om te gaan met "<0,5 g" op etiketten.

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

**Product**: naam, merk, barcode, bron (BLS / Open Food Facts / eigen), versie
of ophaaldatum, basis (per 100 g of 100 ml), dichtheid (optioneel), staat (rauw /
bereid / n.v.t.), voedingswaarden, porties (naam + gram of ml), favoriet.
Corrigeren van een BLS- of Open Food Facts-product maakt een eigen kopie.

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
| 5 | Back-up (naar voren gehaald) | Back-up bewaren en terugzetten |
| 6 | Recepten | Een recept dat je echt maakt |
| 7 | Favorieten, recent, maaltijd kopiëren | Ontbijt van gisteren herhalen |
| 8 | Afwerking en delen | Een bekende laat installeren |

## Wat jij zelf doet
- Fase 0: een gratis GitHub-account en Cloudflare-account maken, en Git koppelen.
  Ik geef per scherm de stappen.
- Fase 3: NEVO downloaden bij RIVM en zelf de voorwaarden accepteren.
- Elke fase: testen op je iPhone.

## Nog na te gaan
- Huidige NEVO-versie en bestandsindeling (fase 3).
- Huidige regels van de Open Food Facts API (fase 4).
- Barcodescannen op jouw iPhone vanaf het beginscherm (fase 4).

## Versie 2: accounts en vrienden (akkoord 2026-12-13)

Stand (versie 1.5): inloggen op gebruikersnaam, vrienden, het dagbericht van de
maker, delen van het dagboek (alleen omhoog) en de dag van een vriend bekijken
zijn gebouwd. Waar hieronder e-mail staat, geldt nu: alleen gebruikersnaam.

### Wat verandert
Tot nu toe staat alles alleen op het toestel. Met vrienden komt je dagboek ook
in een database op internet. Voedingsgegevens zijn gevoelig: iedereen moet
weten wat vrienden kunnen zien, en zijn account kunnen verwijderen.

### Techniek
- Supabase (gratis): inloggen en een Postgres-database, regio EU (nog na te
  gaan in het dashboard).
- Gratis grenzen (nagezocht 2026-12-13): 500 MB database; een project pauzeert
  na een week zonder gebruik.
- Toegangsregels in de database zelf (row level security): je leest alleen je
  eigen gegevens en die van geaccepteerde vrienden die delen.
- Inloggen met e-mail en wachtwoord. Geen inloglink: die opent in Safari en niet
  in de app op je beginscherm.
- Registreren alleen met een uitnodigingscode.
- De app blijft zonder internet werken en synchroniseert daarna.

### Datamodel op de server
- profiel: gebruikersnaam, weergavenaam, wat gedeeld wordt
- vriendschap: aanvrager, ontvanger, status (gevraagd / geaccepteerd)
- logregel, doel, dagtekst: zoals op het toestel, plus eigenaar

### Schermen
- Inloggen en registreren
- Vrienden (tabblad, in plaats van Doelen): lijst met vandaag per vriend,
  verzoeken, toevoegen op gebruikersnaam
- Vriend: dezelfde dagweergave als de jouwe, alleen lezen, met swipen
- Meer: doelen (verhuisd), delen, account verwijderen

### Fases
| Fase | Inhoud | Jij controleert |
|---|---|---|
| A | Account en inloggen | Registreren op je iPhone |
| B | Synchroniseren (eerst een back-up maken) | Dagboek staat er nog, ook offline |
| C | Vrienden toevoegen | Verzoek sturen en accepteren met een tweede persoon |
| D | Dag van een vriend bekijken | Alleen wat gedeeld is, is zichtbaar |

Tests: naast de rekentests ook tests dat een vreemde niets kan lezen.

### Wat jij zelf doet
Een gratis Supabase-account maken en een project aanmaken (ik geef de stappen).

### Keuzes (voorstel)
1. Vrienden zien je dag met producten en totalen; je doelen alleen als je dat
   aanzet.
2. De dagtekst is van jezelf; vrienden zien hem op jouw dag.
3. Alleen met uitnodigingscode registreren.

## Versie 1.6 (gebouwd)
Account-scherm, gewicht met grafiek, basisgegevens, naam en wachtwoord wijzigen,
kiezen wie het dagboek ziet, nieuw invulscherm voor hoeveelheden, niet inzoomen
in de geïnstalleerde app. Vereist opnieuw uitvoeren van supabase/schema.sql.

## Versie 2.0

NEVO is vervangen door BLS 4.0 (zie CLAUDE.md). Fase 3 hierboven beschrijft de oude stand.

## Versie 3.3 t/m 3.8 (akkoord 2026-12-14; 3.3 t/m 3.8 gebouwd)
Gekozen op 2026-12-14. Elke stap gaat los online.

1. 3.3 Gram eerst: bij het toevoegen staat altijd gram (of ml) gekozen. Porties
   kies je zelf. Een bestaande logregel aanpassen houdt zijn eigen eenheid.
2. 3.4 Water en koffie op het dagscherm.
   - Water: knop voor een glas (standaard 250 ml, glasgrootte zelf in te
     stellen) en een knop voor een eigen hoeveelheid; dagdoel bij Doelen.
   - Koffie: apart, met een geschatte hoeveelheid cafeïne per dag. Keuze uit
     filterkoffie (200 ml, ongeveer 90 mg), espresso (60 ml, ongeveer 80 mg) of
     eigen ml en mg. Altijd getoond als "schatting"; cijfers en bron (EFSA)
     controleren bij het bouwen. Telt niet mee als water; melk en suiker log je
     als eten.
   - Staat in de back-up.
3. 3.5 Reeks: hoeveel dagen achter elkaar je hebt gelogd. Vandaag nog niets
   gelogd breekt de reeks niet.
4. 3.6 Maaltijd overnemen: bij een vriend "Neem over" per maaltijd; dezelfde
   waarden, op de dag en maaltijd die je kiest.
5. 3.7 Vrienden: water en koffie zien, en reageren.
   - Water en koffie van een vriend zijn zichtbaar als die het dagboek met jou
     deelt.
   - Duimpje en kort berichtje op de dag van een vriend, alleen zichtbaar voor
     de eigenaar en de schrijver.
   - Nieuwe tabellen met row level security en tests; schema.sql één keer
     opnieuw uitvoeren.
6. 3.8 Advieswaarden: bij vitamines en mineralen de aanbevolen hoeveelheid per
   dag (EFSA), op basis van geslacht en leeftijd. Per stof zelf aan te passen
   naar een eigen doel (minimaal, maximaal of streef); een eigen doel gaat voor
   het advies, en je kunt terug naar het advies. Eerst bron en
   gebruiksvoorwaarden controleren; onbekend blijft leeg.

## Versie 3.9: typen of inspreken (akkoord 2026-12-14, gebouwd)
Gekozen op 2026-12-14 (D en E).

1. Bij toevoegen een veld "Typ of spreek in wat je at", bijvoorbeeld
   "2 snoeppaprika en 1 ei" of "150 g kwark en een banaan". Inspreken gaat met de
   microfoon van het iPhone-toetsenbord; de app zelf neemt niets op.
2. Het ontleden gebeurt op het toestel: gratis, zonder internet en zonder AI.
   Getallen (ook "een", "twee", "halve"), eenheden (g, ml, stuk, portienamen) en
   "en" of komma als scheiding.
3. Altijd eerst een controlescherm: per onderdeel het gevonden product (met
   andere keuzes), de hoeveelheid en de kcal. Niets wordt gelogd zonder bevestigen.
   Niet gevonden of twijfel: zelf kiezen, nooit gokken.
4. Aantal stuks zonder bekend stukgewicht: de app vraagt het aantal gram, en
   onthoudt dat gewicht voor de volgende keer (op het toestel, in de back-up).
   Nooit een geschat gewicht.
5. Unit tests voor het ontleden en het omrekenen.

## Versie 4.0: betere bediening (akkoord 2026-12-14, gebouwd)

Gekozen door de gebruiker: veeg om te wissen, Account inklappen, melding met
ongedaan maken, grotere tekst en knoppen, en na toevoegen niet meer omhoog springen.

## Versie 4.1: dezelfde gegevens in Safari en in de app (akkoord 2026-12-16, gebouwd)

Safari en de app op het beginscherm hebben elk een eigen opslag. Wie is
ingelogd, ziet overal vanzelf hetzelfde (ook op de computer).

### Hoe het werkt
- Geen schakelaar: inloggen is genoeg. Je logt één keer in op elke plek, met
  hetzelfde account. Zonder account blijft de app werken zoals nu.
- Alles blijft op het toestel staan en werkt zonder internet. Is er internet, dan
  gaan wijzigingen omhoog en komen die van de andere plek binnen (bij openen, na
  een wijziging en als internet terug is).
- De eerste keer worden beide verzamelingen samengevoegd. Verschilt iets, dan
  wint de app op het beginscherm (die is nu het meest bij).
- Wissen wordt ook doorgegeven. Is hetzelfde op twee plekken gewijzigd, dan wint
  wat het laatst is gesynchroniseerd.
- Mee: logregels, water en koffie, doelen en glasgrootte, eigen producten en
  recepten, favorieten, foto's bij producten, onthouden woorden en stukgewichten,
  gewicht en basisgegevens.

### Privacy
- Een aparte tabel die volgens row level security alleen jijzelf kunt lezen.
  Vrienden zien niets extra; dagboek delen blijft een aparte keuze.
- De beheerder van het Supabase-project (de maker) kan de inhoud in het
  dashboard wel inzien. Dat geldt voor iedereen met een account, dus de app
  zegt het bij inloggen en registreren.
- Account verwijderen wist de online kopie. Uitloggen laat de gegevens op het
  toestel staan.
- Vervangt de regels "gewicht en basisgegevens blijven op het toestel" (1.6) en
  "terughalen gaat via de back-up, niet via de server" (1.5), voor wie is
  ingelogd. De back-up blijft bestaan.

### Stappen
1. Tabel en regels in schema.sql, getest met PGlite (ander account kan niet
   lezen of schrijven). Daarna voer jij schema.sql opnieuw uit in Supabase.
2. Samenvoegen als losse functie met unit tests: nieuw, gewijzigd, gewist,
   botsing, eerste keer, ander account op hetzelfde toestel (eerst vragen).
3. Synchroniseren van dagboek, water, doelen en producten; melding over privacy bij inloggen.
4. De overige gegevens, en testen met twee browsers naast elkaar.

Kosten: geen (gratis deel van Supabase, 500 MB).

## Versie 5.0: licht en fris (akkoord 2026-12-16, gebouwd)

Eerst ontwerp A, daarna koos de gebruiker C (versie 5.1, kleurrijk). Alleen
uiterlijk; gegevens en berekeningen gelijk.

## Versie 5.2: compacter (akkoord 2026-12-16, gebouwd)

Vier voorstellen: compacter dagscherm, lege maaltijden klein, één balk om toe te
voegen, rustiger portiescherm.

## Versie 5.3: zachter donker (akkoord 2026-12-16, gebouwd)

Alleen kleuren: grijze achtergrond en kaarten, rood #e5383b, lichter rood voor
tekst. Ringen blijven amber, groen en blauw.

## Versie 5.4: compacte dagvakjes (akkoord 2026-12-16, gebouwd)

In de weekbalk staan dag en datum naast elkaar in een lager vakje.

## Versie 6.0: zakelijker, zoeken, camera en etiket (verzoek 2026-12-23, gebouwd)

- Barcode met de camera in de app; die blijft na een scan twee minuten klaarstaan. Een foto kan ook.
- Zoeken: het product zelf eerst, enkelvoud bij meervoud, gewone namen (gouda, spaghetti).
- Etiket: waarden niet meer weggooien als de kolomkop niet leesbaar is.
- Stijl: minder rood, vaste hoeken, zoekbalk bij Producten bovenaan, terugknop bij doelen.

## Versie 6.1 en 6.2 (2026-12-23)
- 6.1: elke hoofdwaarde en maaltijd een eigen volle kleur.
- 6.2: dagscherm met één groot getal en een balk in plaats van ringen, diepblauwe
  achtergrond, nieuw toevoegscherm, animaties, alleen ronde verlopen.

## Versie 7: winkelproducten (akkoord op 2026-12-23; stap 1 t/m 3 gebouwd in 7.0)

Doel: producten van Albert Heijn, Jumbo, Plus, Lidl, Makro en merken vinden door
te typen, niet alleen door te scannen. BLS blijft de bron voor onbewerkt eten.

### Bronnen

| Bron | Inhoud | Oordeel |
|---|---|---|
| Open Food Facts | ruim 69.000 producten in Nederland met voedingswaarden | gebruiken: gratis, open licentie (ODbL), nu al de bron bij scannen |
| LEDA (Voedingscentrum en RIVM) | meer dan 150.000 producten, van fabrikant en winkel, dagelijks bijgewerkt | beste kwaliteit, maar alleen voor Voedingscentrum en RIVM; toegang vragen kan |
| Websites en apps van winkels | eigen assortiment | niet doen: geen openbare toegang of toestemming |

Steekproef in Open Food Facts (200 per winkel, 2026-12-23). Compleet = kcal, vet,
koolhydraten en eiwit ingevuld. Verdacht = kcal past niet bij die waarden.

| | Compleet | Verdacht | Niet bijgewerkt in 3 jaar |
|---|---|---|---|
| Albert Heijn | 178 | 2 | 7 |
| Jumbo | 141 | 2 | 10 |
| Plus | 194 | 0 | 4 |
| Lidl (op winkel) | 171 | 2 | 60 |
| Makro (merk aro, ook buitenlands) | 126 | 3 | 28 |

### Stappen
1. **7.0 Winkelproducten zoeken.** Een eigen Nederlandse lijst uit de export van
   Open Food Facts, los van BLS. Alleen producten met naam, kcal, vet, koolhydraten
   en eiwit. Werkt na de eerste keer laden ook zonder internet.
2. **7.1 Controle.** kcal boven 900, kcal die niet past bij de waarden, suikers
   boven koolhydraten of verzadigd boven vet: niet in de lijst. Bij elk product
   bron en datum; ouder dan 3 jaar krijgt "controleer het etiket".
3. **7.2 Filter op winkel en merk**, en verversen met een script (elke maand).
4. **7.3 Ontbrekend product:** barcode en etiketfoto in één keer, daarna voor
   iedereen in de kring (bestaat al grotendeels).

De lijst blijft een apart bestand onder ODbL, met bronvermelding.

Gebouwd: 61.925 producten. In de export staan bij ruim 10.000 Nederlandse producten
ook schattingen (bijvoorbeeld kaaswaarden bij kwark). Alles wat geschat is of dat kan
zijn, is weggelaten of onbekend gemaakt; 24 producten vergeleken met de bron, alle goed.

## Meldingen (verzoek van de gebruiker op 2026-12-23; gebouwd in 7.1)

- Web push, gratis; op de iPhone alleen vanaf het beginscherm en met een account.
- Per maaltijd een herinnering op een eigen tijd (Nederlandse tijd), alleen als er
  nog niets is gelogd. De server kijkt of er iets staat, niet wat.
- Vrienden: berichtje, duimpje, verzoek, geaccepteerd; en een bericht van de maker.
- Eenmalig nodig: schema.sql uitvoeren in Supabase en VAPID_PRIVATE_KEY als geheim
  bij Cloudflare. Zonder die twee werkt de rest van de app gewoon.
