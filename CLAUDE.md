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

- Versie 1.9: knop "Voeg toe" naast de grammen. Stijl is zwart met rood verloop en
  doorschijnend wit glas; geen witte vlakken meer (vervangt de witte delen van 1.7 en 1.8).

- Versie 2.0: NEVO is vervangen door BLS 4.0 (bevestigd door de gebruiker op
  2026-12-13). Namen zijn uit het Engels in het Nederlands vertaald; fouten in een
  naam herstel je in scripts/bls-namen.tsv. BLS geldt per 100 g, ook voor dranken.

- Versie 2.1: profielfoto en tekstje "Over mij" (tabel cards), alleen zichtbaar
  voor vrienden en voor wie jij een verzoek stuurde. Vriendenprofiel toont foto,
  tekstje, laatste 7 dagen, doelen en gedeelde producten, volgens wat diegene deelt.

- Versie 2.2: bronvermeldingen staan alleen nog bij Account onder "Bronnen" (daar
  laten staan: verplicht door de licenties). Geen "Stel je doelen in" op het
  dagscherm. Vandaag in de navigatie: vanuit het dagboek naar vandaag, vanuit een
  ander scherm naar de laatst geopende dag.

- Versie 2.3: foto's bijsnijden (profiel en product). Eigen foto per product in de
  tabel photos (ook BLS en Open Food Facts), in de back-up; bij gedeelde eigen
  producten en recepten gaat de foto mee in foods.data.

- Versie 2.4: etiket uitlezen met Cloudflare Workers AI (gratis deel, gebruiker
  koos dit op 2026-12-13), via src/worker (/api/label), alleen met ingelogd
  account. Model Gemma 4: gebruik geen Llama-visionmodellen (licentie sluit de
  EU uit). De waarden worden alleen vooraf ingevuld; onleesbaar blijft leeg.

- Versie 2.5: volgorde overal energie, vet, koolhydraten, eiwit, zout;
  subwaarden (verzadigd, suikers, vezels, enz.) ingesprongen onder hun waarde.
  Etiket lezen zonder denkstap van het model (snelheid).

- Versie 3.0: effen bijna-zwarte achtergrond en dichte vlakken, rood alleen als
  accent. Rode knoppen houden hun verloop en de navigatie is liquid glass; niet
  te kaal. Geen verloopvlekken of doorschijnende vensters (vervangt de stijl van
  1.2 en 1.9; de gebruiker vond dat rommelig bij vensters).

- Versie 3.1: dagscherm toont alleen de hoofdwaarden in losse vakjes, in de
  volgorde koolhydraten, eiwit, vet. Zout, verzadigd vet, suikers en
  vezels staan alleen in het totaaloverzicht ("Alle voedingsstoffen"). Geen lijst
  in plaats van vakjes. Elders blijft de volgorde vet, koolhydraten, eiwit.

- Versie 3.2: de beheerder (is_admin) ziet bij Vrienden "Andere gebruikers": de
  namen van alle accounts die nog geen vriend zijn (functie other_users). Alleen
  namen; foto, tekst en dagboek blijven voor vrienden.

- Versie 3.3: bij toevoegen staat altijd gram (of ml) gekozen, niet een portie.

- Versie 3.4: water en koffie onderaan het dagscherm (glas standaard 250 ml, zelf
  in te stellen). Cafeïne is altijd een schatting (EFSA: filterkoffie 200 ml 90 mg,
  espresso 60 ml 80 mg). Koffie telt niet als water. Zie PLAN.md voor 3.5 t/m 3.8
  (akkoord op 2026-12-14).

- Versie 3.5: reeks dagen achter elkaar gelogd (alleen eten), bij vandaag.
  3.6: maaltijd van een vriend overnemen met dezelfde waarden.

- Versie 3.7: water en koffie horen bij "dagboek delen" (tabel drinks).
  Reacties (duimpje en berichtje, tabel reactions) zien alleen de eigenaar en de
  schrijver.

- Versie 3.8: advieswaarden voor vitamines en mineralen uit EFSA (september 2017,
  volwassenen, src/domain/advice.ts). Ter informatie, geen waarschuwing; een eigen
  doel gaat voor. Stoffen zonder waarde in die bron (o.a. natrium) blijven leeg.
  Bronvermelding bij Account onder "Bronnen".

- Versie 3.9: bij toevoegen een zin typen of dicteren; ontleden op het toestel
  (src/domain/sentence.ts), altijd eerst een controlescherm. Niet zelf kiezen bij
  twijfel; stukgewichten alleen van het product of door de gebruiker gewogen.

- Versie 4.0: na toevoegen blijft de pagina staan waar je was, met onderaan een
  melding om ongedaan te maken (ook na wissen). Logregels veeg je naar links om te
  wissen. Account bestaat uit inklapbare onderdelen. Basistekst is 17px.

- Versie 4.1: wie ingelogd is, heeft overal dezelfde gegevens (tabel vault, alleen
  zelf te lezen; src/cloud/vault.ts en merge.ts), zonder schakelaar. Bij de eerste
  keer wint de app op het beginscherm. Vervangt voor ingelogden de regels van 1.5
  en 1.6 dat producten, gewicht en basisgegevens op het toestel blijven.

- Versie 4.2: soepeler. Schermen komen zacht binnen (geen view transitions meer:
  die lieten twee schermen door elkaar zien); een venster schuift weg bij sluiten.

- Versie 5.1: kleurrijke donkere stijl (ontwerp C, keuze van de gebruiker op
  2026-12-16; vervangt het lichte ontwerp A van 5.0 en de stijl van 3.0). Drie
  ringen (koolhydraten amber, eiwit groen, vet blauw) om de kcal, koraalrood als
  accent, reeks als label naast het logo. Het app-icoon blijft zwart met rood.

- Versie 5.2 (vier voorstellen, akkoord op 2026-12-16): dagscherm met één
  kopregel en kleinere ringen; lege maaltijden samen in één kaart; één balk voor
  zoeken en een zin typen; met + dezelfde portie als vorige keer; bij toevoegen
  staat de vorige portie in g of ml ingevuld, alleen de knop naast de grammen.
- Versie 5.3: zachter donker (keuze van de gebruiker op 2026-12-16): grijze
  achtergrond (#2a2a2e) en kaarten (#37373c) in plaats van blauwzwart. De indeling
  van 5.1/5.2 en de verschillende ringkleuren (amber, groen, blauw) blijven.
- Versie 5.4: dagvakjes in de weekbalk compact, dag en datum op één regel
  ("wo 16"), zoals in het voorstel van 5.2.
- Versie 6.0 (verzoek van de gebruiker op 2026-12-23): zakelijker. Rood alleen
  voor de belangrijkste knop en de gekozen dag; titels wit, plusknoppen bij
  maaltijden grijs, kleur in de ringen en in stippen. Kleuren van 5.3 blijven.
  Barcode scannen gebeurt met de camera in de app (keuze van de gebruiker, 6.0.2);
  een foto is het alternatief. iOS onthoudt de toestemming niet (WebKit-bug
  327237), dus de camera blijft na een scan twee minuten klaarstaan. Zoeken zet het product zelf
  boven gerechten en gebak. Etiket: ook zonder leesbare kolomkop invullen (met
  melding); een portie met bekend gewicht wordt omgerekend naar 100 g.
- Versie 6.1: levendiger (verzoek van de gebruiker op 2026-12-23). Elke hoofdwaarde
  en maaltijd heeft een eigen volle kleur (vakje, icoon en plusknop), water blauw,
  koffie bruin, gekozen knoppen rood. Vervangt de grijze plusknoppen van 6.0.
- Versie 6.2 (verzoek van de gebruiker op 2026-12-23): geen ringen meer op het
  dagscherm, die vond de gebruiker onoverzichtelijk. Eén groot getal (kcal over)
  met een balk; koolhydraten, eiwit en vet met een balkje in hun vakje. Vervangt
  de ringen van 5.1 t/m 6.1. Verlopen mogen, maar alleen rond, nooit lineair.
  Animaties: schakelaar, ingedrukt houden om te wissen, meetrekkende plusknop,
  glijdende keuze, overvloeiend laadscherm, voortgang in de knop, maaltijdmenu,
  breder zoekveld, kantelen bij vegen, hartje voor favorieten. Achtergrond is
  diepblauw (#1f2b3a; vervangt het grijs van 5.3). Bij toevoegen: twee knoppen
  (scan barcode, lees etiket) en per product de drie hoofdwaarden in kleur. De
  camera-app van de iPhone opent nooit vanzelf. Knoppen om toe te voegen
  (maaltijden, water, koffie) zijn vol gekleurd, zodat duidelijk is waar je drukt.
- Versie 6.3 (verzoek van de gebruiker op 2026-12-23): maaltijden zijn standaard
  dichtgeklapt en klappen los van elkaar open (meerdere tegelijk mag). Dicht: kcal,
  koolhydraten, eiwit en vet van de maaltijd; open: hetzelfde per product. Logo met
  naam staat linksboven op een eigen regel (het hele varken, geen rondje), de
  reeks is een vlam met een getal. Gegeten staat links en over rechts. De maker
  heeft bovenaan een kleine knop "+ Bericht". Datum: "Woensdag 23", maand eronder.
- Versie 6.4 (verzoek van de gebruiker op 2026-12-23): belangrijkste knoppen in
  kleur: rood = opslaan of hoofdactie, blauw = iets erbij of aanpassen, groen =
  recept of akkoord. Producten hebben een gekleurd vakje met een plaatje per soort
  eten (src/domain/kind.ts), koolhydraten, eiwit en vet staan er met naam in kleur
  bij. Producten, Vrienden en Account beginnen met een gekleurde kaart met rond
  verloop, zoals het dagscherm. In de navigatie heeft elk scherm een eigen kleur.
  Gemiddelden gaan alleen over dagen waarop iets is gelogd, nooit een lege dag als 0.
- Versie 7.0 (akkoord op 2026-12-23): winkelproducten zoeken in een eigen lijst uit
  Open Food Facts (public/winkel.txt, los van BLS, ODbL), met keuze per winkel.
  De export bevat ook schattingen zonder merkteken: die gaan eruit (isEstimated in
  scripts/winkel-convert.mjs). Onvolledige of tegenstrijdige producten staan er niet in; ouder dan 3 jaar krijgt
  "controleer het etiket". Een winkelproduct wordt pas bewaard als je het logt.
- Versie 7.1 (verzoek van de gebruiker op 2026-12-23): meldingen via web push, per
  maaltijd met eigen tijd (alleen als er nog niets is gelogd) en voor berichten van
  vrienden en de maker. Alles staat standaard uit. Cloudflare kijkt elke minuut
  (src/worker/push.ts); de wachtrij staat in Supabase (push_queue). De geheime sleutel
  staat alleen bij Cloudflare als VAPID_PRIVATE_KEY, nooit in de repository; in
  schema.sql staat de vingerafdruk (push_allowed).
- Versie 7.2 (verzoek van de gebruiker op 2026-12-23): staan meldingen op dit toestel
  nog niet aan, dan vraagt de app dat bij elke keer openen in een venster (src/ui/PushPrompt.tsx),
  alleen op het beginscherm en met een account. iOS toont de eigen vraag pas na een
  tik. Niet meer vragen na een weigering, na "Vraag dit niet meer" of na zelf uitzetten.
  Welke meldingen je krijgt, kies je daarna zelf; die staan nog steeds standaard uit.
- Versie 7.3 (keuze van de gebruiker op 2026-12-23 uit vier ontwerpen): logo is het
  "vlamvarken", een varkenskop in de vorm van een vlam, ook als app-icoon (op zwart met
  rood). Vervangt het zittende varken. De tekeningen staan in scripts/logo/*.svg; de
  PNG's in public/ zijn daarvan gemaakt.
- Versie 8.0 (verzoek van de gebruiker op 2026-12-23): schaduwen op vakken en tekst, en
  opmaak die er minder "AI" uitziet ("drukwerk", onderaan src/app.css). Eén lichtbron
  linksboven, schaduwen in lagen in de tint van de achtergrond (--lift-1/2/3). Knoppen zijn
  toetsen met een harde onderrand die indrukken; invulvelden en balken liggen verdiept
  (--sunk). Titels en grote getallen hebben een verschoven drukschaduw. Rasterstippen
  (src/raster.svg) in de kopkaart, stippellijn tussen naam en getal, ronde letters van
  iOS voor koppen, getallen en knoppen, productplaatjes iets scheef. Elk scherm begint
  met dezelfde kopkaart als het dagscherm (src/ui/ScreenHead.tsx); Producten, Vrienden
  en Account hebben ook het logo bovenaan. Nieuwe schermen dus ook met ScreenHead.
  Vloeiende hoeken (corner-shape) werken pas vanaf iOS 27.3; daarvoor gewoon rond.
- Versie 8.1 (verzoek van de gebruiker op 2026-12-23): laadvlakken in de vorm en maat van
  wat er komt (src/ui/Skeleton.tsx, per soort: dag, producten, vrienden, profiel...), zodat
  niets verspringt. Het opstartscherm (src/ui/StartShell.tsx) komt bij het bouwen in
  index.html. Na 8 seconden staat erbij dat het lang duurt. Leeg en mislukt hebben een
  eigen blok met het varken (src/ui/Empty.tsx), bij mislukt met "Probeer opnieuw". Nieuwe
  schermen die iets ophalen dus ook: laden, leeg en mislukt.
- Versie 9.0 (verzoek van de gebruiker op 2026-12-26): knop "Ik ben een dik varken geweest"
  op het dagscherm (vandaag en gisteren). Die dag krijgt een eigen, modderbruine opmaak met
  schandkaart (src/ui/PigDay.tsx), voor jezelf en bij vrienden, en alle vrienden krijgen een
  melding: één keer per dag, na een halve minuut, zodat terugdraaien nog kan. Tabel pigs:
  alleen jezelf uitroepen, nooit een ander; alle vrienden zien het, ook zonder "dagboek
  delen" (de app zegt dat vooraf). Meldingsschakelaar "Varkensalarm" onder "Vrienden en
  berichten". Grappen gaan nooit over minder eten, vasten of goedmaken.
  Een aangetikte melding opent waar die over gaat (src/lib/tapped.ts leest het kenmerk van de
  melding): maaltijd = toevoegen, berichtje = die dag, varken = die dag van je vriend.
- Versie 9.0.1: Safari (WebKit) geeft "Unable to open cursor" als je unieke waarden opvraagt
  en er niets is; de app opende daardoor niet na opnieuw installeren of bij een lege week.
  Dus nooit uniqueKeys() of distinct() van Dexie. Een opslagfout wordt twee keer vanzelf
  opnieuw geprobeerd en toont dan de echte fout. Chromium heeft deze fout niet: test opslag
  ook in WebKit (apt: webkit2gtk-driver, MiniBrowser onder Xvfb).

## Kernfuncties (versie 1)
1. Eten loggen per maaltijd (ontbijt, lunch, diner, tussendoor) in gram of ml.
   Porties ("1 snee") mogen, maar worden altijd omgerekend naar gram (of ml).
2. Barcode scannen met de camera; gegevens via de Open Food Facts API.
3. Zoeken in BLS (onbewerkte producten en gerechten).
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
- Elk product toont zijn bron: BLS, Open Food Facts of eigen invoer (NEVO staat
  nog bij logregels van vóór versie 2.0).
- Onderscheid tussen rauw en bereid gewicht.
- Elke logregel bewaart de waarden van dat moment; latere productwijzigingen
  veranderen de geschiedenis niet.
- Unit tests voor alle berekeningen en omrekeningen.
- Rond alleen af bij het tonen, niet bij opslaan of rekenen.
- Interface in het Nederlands, komma als decimaalteken (invoer: komma en punt).

## BLS-voorwaarden (versie 4.0)
- Licentie CC BY 4.0. Vermeld bron, DOI (10.25826/Data20251217-134202-0),
  licentie en dat de namen zijn vertaald (BLS_REFERENCE in src/domain/bls.ts).
- Waarden niet wijzigen (alleen eenheden omrekenen). Een correctie wordt een
  nieuw product "eigen invoer". Onbekend blijft onbekend; TR en <LOD zijn "sporen".
- Bron: https://blsdb.de (Max Rubner-Institut).

## Later (niet bouwen, wel rekening mee houden)
Week- en maandgrafieken van voeding, export naar CSV. Back-up: zie PLAN.md.

## Werkwijze
- Bij onduidelijkheid eerst vragen.
- Niet bouwen voordat PLAN.md is goedgekeurd.
- Kleine stappen. Na elke stap werkt de app: draai build en tests en zeg wat op
  de telefoon gecontroleerd moet worden.
- Commit na elke werkende stap.

## BLS bijwerken
`node scripts/bls-import.mjs <pad naar BLS_..._Daten_..._DE.xlsx>` maakt
`public/bls.json`. De namen staan per BLS-code in `scripts/bls-namen.tsv`; het
script stopt als een naam ontbreekt of een eenheid anders is. Pas daarna de
versie in `scripts/bls-convert.mjs` en BLS_REFERENCE aan.

## Winkelproducten bijwerken (ongeveer elke maand)
`node scripts/winkel-download.mjs <tijdelijk.tsv>` leest de export van Open Food
Facts (ruim 1,5 GB, wordt niet bewaard), daarna maakt
`node scripts/winkel-import.mjs <tijdelijk.tsv>` het bestand `public/winkel.txt`.
