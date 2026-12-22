# Autofit

Web-app (PWA) met fitness-routines voor in de geparkeerde auto; eenvoudige eigen variant van Sworkit. Alleen voor de iPhone (Safari › Zet op beginscherm). Voertaal Nederlands.

## Opzet
- Statisch, geen build-stap: `index.html`, `style.css`, `app.js` (ES-module), `sw.js` (offline), `manifest.webmanifest`, iconen (`icon-180/192/512.png`).
- Opslag lokaal per apparaat: localStorage `autofit.oefeningen`, `autofit.routines`, `autofit.instellingen`, `autofit.logboek`, `autofit.thema` (gewone tekst "licht"/"donker"). Foto's in IndexedDB `autofit` › store `fotos` (Blob, sleutel = oefening-id, vierkant 512 px JPEG via `verklein()`). Sleutels niet hernoemen, anders zijn gegevens weg.
- `STANDAARD_OEFENINGEN` en `STANDAARD_ROUTINES`: nieuwe standaarden komen na een update vanzelf bij bestaande gebruikers, elk maar één keer (`autofit.aangeboden` = ids die al zijn aangeboden; installaties van vóór die lijst kregen `V1`). Wat Remco zelf verwijdert, komt dus niet terug. Een nieuwe standaardoefening of -routine = toevoegen met een nieuw id; nooit een bestaand id hergebruiken. Back-up via Instellingen (JSON met foto's als data-URL; delen via `navigator.share`). Importeren: een back-up vervangt alles; een pakket (JSON met `"pakket": naam`, verder hetzelfde formaat) vult aan (`voegPakketToe`: alleen nieuwe ids, foto's alleen voor oefeningen zonder foto; `"met": {id: waarde}` zet wel de MET van oefeningen die er al zijn).
- Plaatjes uit Sworkit (screenshots van Remco) horen niet in deze openbare repository. Die gaan via een pakket rechtstreeks naar de iPhone. De kettlebell- en dumbbelloefeningen (ids `kb-…` en `db-…`) en hun routines staan daarom alleen in zo'n pakket, niet in `STANDAARD_OEFENINGEN`.
- Pakket "7-minutenworkout en 42-krachtroutine" (december 2026, ook alleen als pakket): routines `zevenminuten` (13 × 30 s, zijplank links en rechts apart) en `kracht42` (21 herhalingen omgerekend naar tijd, samen ± 15 min), beide `soort: "Core-training"`. Gedeelde oefeningen `squat`, `plank`, `zijplank-l`, `zijplank-r`; `kb-swing` wordt hergebruikt. Het pakket zet ook de bijgestelde MET-waarden (kettlebell swings 9,8 volgens Compendium 2024, front squat en figure 8 6, Russian twist 5, leg reach 4,5, dumbbell swing 8). 7-minutenworkout gemiddeld MET ± 6 (Ring & Astorino 2020: piek-VO2 81% van max, het hoogst bij lunges en step-ups; step-up volgens de ACSM-stapformule); bij ± 82 kg ± 44 kcal. Pauzes tellen nog steeds niet mee; meetellen zou de 7-minutenworkout ± 15% hoger maken. Foto's: uitsnedes uit Remco's eigen afbeelding "Fit naar 45" plus eigen getekende figuren (navy shirt, donkere short) voor de 7-minutenoefeningen die daar niet in staan.
- Routinelijst: compacte kaarten zonder emoji's (tijd · kcal · aantal oefeningen op één regel), zodat 8 routines op een iPhone zonder scrollen passen.
- Schermen: Routines (lijst met ▶, bewerken + Start), Oefeningen (titel, emoji of foto, omschrijving, standaardduur, MET), Logboek (deze week + lijst), Instellingen. Navigatie via `nav` en `toon()`; knoppen via `data-actie` (één click-listener), velden via `data-veld`.
- Herhalingen (optioneel, `herh: {aantal, aan, los, aanTekst, losTekst}`): de duur ligt dan vast op aantal × (aan + los) (`duurVan`), ook in routines (geen stapper). De speler telt per herhaling af (`deelstap`), de stem zegt `aanTekst`/`losTekst`, de rust kleurt als een pauze. Gebruikt door 360° ademhaling, Buikaanspanning en Bilactivatie (routine "Activatie en houding").
- Calorieën: actieve kcal = (MET − 1) × gewicht × uren (`kcalVoor`). Pauzes tellen niet mee. Zittende oefeningen hebben MET 1,3 tot 4; bewust lager dan Sworkit.

## Speler
- Routine → fasen (`fasenVan`): oefening, pauze, oefening, …, ook tussen de rondes; aftellen (`klaar`) vooraan.
- Timer rekent met `Date.now()` (`faseStart`), niet met tikken: na het wegleggen van de telefoon worden gemiste fasen ingehaald (zonder geluid). Handmatige pauze schuift `faseStart` op en telt niet mee.
- Tijdens de pauze staat de volgende oefening al in beeld. Stem (speechSynthesis, nl-NL), piepjes bij 3-2-1 (Web Audio), scherm aan (Wake Lock).
- Een nieuwe service worker herlaadt de pagina niet midden in een training (`herladenNaSpel`).

## Apple Gezondheid
- Een web-app kan niet naar HealthKit schrijven. Daarom opent het eindscherm (en het logboek) `shortcuts://run-shortcut?name=<opdracht>&input=text&text=<JSON>`.
- JSON: `soort`, `start` en `eind` (lokaal, "yyyy-MM-dd HH:mm:ss"), `minuten` (1 decimaal), `seconden`, `kcal`, `routine`. Duur = actieve tijd zonder aftellen en handmatige pauzes.
- `soort` = workouttype, per routine te kiezen in de routine (`r.soort`, select onder Pauze): `SOORTEN` = "High Intensity Interval Training" (standaard), "Core-training", "Traditionele krachttraining". Zonder eigen keuze bepaalt de naam het (`SOORT_PER_NAAM`: Auto-oefeningen → Core-training, Kettlebell en Dumbbells → Traditionele krachttraining). De soort gaat mee in het logboek (`l.soort`; oude regels zonder soort vallen terug op de routinenaam). In de opdracht: Haal woordenboekwaarde op (`soort`) → Als … bevat Core / Anders Als … bevat kracht / Anders HIIT, elk met een eigen Leg work-out vast (Afstand 0).
- De opdracht (standaardnaam "Autofit naar Gezondheid") maakt Remco zelf; de stappen staan in Instellingen (`UITLEG_OPDRACHT`). Kern (Nederlandse namen): Haal woordenboek op uit (Invoer opdracht) → Leg work-out vast, type High Intensity Interval Training, velden = variabele Woordenboek met sleutel `start` / `seconden` (eenheid seconden) / `kcal`. Duur in `minuten` (decimaal, bijv. 0.2) kwam bij een test van 10 s als 0 binnen → "endDate must be after startDate"; daarom hele seconden. Remco gebruikte eerst per waarde nog eens "Haal woordenboek op uit"; dat werkt niet. **Afstand moet gevuld zijn (vast 0)**, anders faalt Leg work-out vast met "Er heeft zich een probleem voorgedaan". Zo werkt het bij Remco (december 2026). Bekend: de duur van Log Workout valt soms op 0 s of 5 min.
- Status per training in het logboek: `null` (nog niet), `"verstuurd"` (Opdrachten geopend; of het lukte weet de app niet), `"watch"` (Watch heeft gemeten).
- Apple Watch Ultra: losse achtergrondmetingen van de hartslag verschijnen vanzelf bij de workout. Echte meting = HIIT op de Watch starten en in de app "Niet opslaan, mijn Watch heeft gemeten" kiezen (anders dubbel).

## Online
- GitHub: RvdAkker/autofit. GitHub Pages vanaf `main`: https://rvdakker.github.io/autofit/ (gratis Pages kan alleen als de repository openbaar is). `noindex` staat in de `<head>`.

## Let op
- Verhoog `VERSIE` in `sw.js` bij elke wijziging. Instellingen toont de versie uit de cachenaam.
- Lokaal testen: `python3 -m http.server 8765` in deze map, dan http://localhost:8765.
