# Fragmentation

Picchiaduro 2D con combattenti disegnati a mano e fondali con profondità 3D, destinato a un progetto **Godot 4** pulito.

**Traguardo iniziale** — Due persone scelgono un combattente, giocano un incontro completo sullo stesso dispositivo e possono chiedere la rivincita. Un solo stage, curato fino alla qualità visiva prevista per il gioco. Il resto del roster viene dopo questa verifica.

## Stato attuale

- **Asset e moveset dei primi due combattenti pronti** (`KKK` e `Slave`): **104 clip totali** (52 per personaggio), comprendenti movimenti, normali in piedi/accovacciate/in salto, parate, reazioni ai colpi, KO, intro, vittorie, special e 3 Super (LV1, LV2, LV3) per ciascun personaggio.
- **Archivio mosse, VFX ed editor frame data a 60 Hz** operativo in [`demo-moves/`](demo-moves/) con export JSON (`fragmentation.moves.v1`) e suite di test automatici.
- **Prototipo Godot 4.7** in [game/](game/) con KKK e Slave nel campo di cotone, simulazione separata dalla grafica e una prima selezione delle animazioni.

### Avvio del prototipo

Su Windows eseguire `avvia-gioco.cmd` oppure aprire `game/project.godot` in Godot 4.7 e premere F5. Il launcher usa il percorso locale di Godot 4.7.2, modificabile tramite la variabile di ambiente `GODOT`. Il server web non serve.

| Azione | P1 KKK | P2 Slave | Controller Xbox |
|---|---|---|---|
| Movimento | A / D | ← / → | Croce o levetta sinistra |
| Salto | W | ↑ | Direzione su |
| Accovacciata | S | ↓ | Croce o levetta verso il basso |
| Scatto | A A o D D | ← ← o → → | ← ← o → → |
| Super 1 | S, S+D, D + Z+X | ↓ ↘ → + U+O | ↓ ↘ → + X+Y |
| Super 2 | S, S+D, D + 1+2 | ↓ ↘ → + 7+8 | ↓ ↘ → + A+B |
| Super 3 | S, S+D, D + X+V | ↓ ↘ → + O+P | ↓ ↘ → + Y+RB |
| Shatter | Q o V+3 | L o P+9 | LB o RB+RT |
| Deflect | E o X+2 | K o O+8 | LT o Y+B |
| Surge | Tieni Deflect e premi D D | Tieni Deflect e premi → → | Tieni Deflect e premi → → |
| Pugno leggero / medio / pesante | Z / X / V | U / O / P | X / Y / RB |
| Calcio leggero / medio / pesante | 1 / 2 / 3 | 7 / 8 / 9 | A / B / RT |
| Parata in piedi | Indietro | Indietro | Indietro |
| Pugni accovacciati | S + Z / X / V | ↓ + U / O / P | ↓ + X / Y / RB |
| Calci bassi | S + 1 / 2 / 3 | ↓ + 7 / 8 / 9 | ↓ + A / B / RT |
| Parata bassa | S + indietro | ↓ + indietro | ↓ + indietro |
| Reset | R | R | — |

**Tutorial** — Apri Guide o la pausa e premi T oppure R3. La tabella assume che il personaggio guardi a destra. Se guarda a sinistra, inverti le direzioni orizzontali, anche per il doppio avanti di Surge. Per esempio P2 a inizio incontro esegue Super 1 con ↓ ↙ ← + U+O.

Per una Super completa il quarto di luna anche durante una combo. Premi i due pulsanti insieme o a distanza di massimo 3 frame (50 ms a 60 Hz), in qualsiasi ordine. Dopo il quarto di luna, il gioco attende fino a 3 frame prima di confermare una special a pulsante singolo. Per Perfect Deflect attiva Deflect appena prima dell'impatto. Per Surge mantieni Deflect durante entrambi i tocchi avanti.

Premi **F6** per confrontare gli impatti dei normali e delle parate. **Nuovi** include piccole variazioni di tono e volume e un accento sui contrattacchi. **Base** ripristina i campioni originali. La scelta resta attiva cambiando stage nella stessa sessione.

### Combo in Godot

Le normali a terra si possono cancellare dopo un contatto, anche in parata. Premi il tasto successivo poco prima dell'impatto (fino a 5 tick) o durante il fermo immagine. Un leggero può continuare con un leggero o un medio, un medio con un pesante. Puoi concatenare fino a tre leggeri. Ogni intensità permette di passare a una special.

Prova a distanza ravvicinata. Le frecce indicano i comandi per chi guarda a destra.

| Personaggio | Sequenza |
|---|---|
| KKK | LP → MP → HP → ↓↘→ + MP |
| KKK | ↓ + MK → ↓↙← + MP |
| Slave | LP → MP → ↓↘→ + HP → premi di nuovo P durante il trascinamento |
| Slave | ↓ + MP → ↓↙← + MP |

Il contatore mostra colpi e danno totale a partire dal secondo colpo. Il danno scende di 10 punti percentuali a colpo fino al 30%. La parata non aggiunge danni. Dopo il lancio sono consentiti al massimo due colpi aggiuntivi in aria. In allenamento la vita si ripristina quando il bersaglio torna libero.

I file `game/combos/kkk.gd` e `game/combos/slave.gd` definiscono finestre, danni e transizioni consentite. In Match le Super consumano rispettivamente 1, 2 e 3 barre. In allenamento puoi esercitarti senza questo costo.

### Special in Godot

Le direzioni sono relative a chi guarda verso destra. Inverti destra e sinistra dopo uno scambio di lato. P indica un pugno, K un calcio.

| Comando | KKK | Slave |
|---|---|---|
| ↓↘→ + P | Purification | Chain Hook |
| ↓↙← + P | Hellfire | Iron Cyclone |
| ↓↘→ + K | Spectral March | Ground Breaker |
| ↓↙← + K | Spectral March | Ground Breaker |

Con Slave, premi di nuovo un pugno dopo l’aggancio, durante il trascinamento, per Chain Uppercut. Tenere premuto il primo pugno esegue solo Chain Hook.

Iron Cyclone accetta anche →↓↘ + P. Per KKK il quarto di luna completo ↓↘→ senza pulsante avvia Spectral March medio. Premi un calcio in uscita dal fumo per Phantom Kick. Se hai iniziato lo scatto con un calcio, rilascialo e premilo di nuovo. Tenere premuto non attiva il colpo.

Per KKK la versione leggera parte più lentamente e recupera prima. Quella pesante parte più rapidamente e recupera più tardi. Il proiettile di Purification viaggia al 92%, 115% o 142% della velocità della demo.

Per rigenerare gli atlanti trasparenti a 30 fps dai renderer della demo esegui `node tools/special-fx.cjs` con Chrome installato. Puoi indicare il percorso dell'eseguibile nella variabile `CHROME`. Per aggiornare le tracce sonore esegui `node tools/motion-audio.cjs`.

All’avvio KKK e Slave eseguono le intro in sequenza. Spazio o Start salta la presentazione, I la ripete. Premi due volte la stessa direzione entro 16 tick (circa 0,27 secondi) per scattare oppure usa la combinazione indicata. Per il salto direzionale tieni premuta una direzione mentre salti. I controller seguono l'ordine di connessione.

La scena separata `arena.tscn` (F6 in Godot) conserva la prova di combattimento con parata (F/K) e pugno leggero (G/L).

### Panoramica dello stage

Durante un salto verticale, in avanti o indietro puoi eseguire un pugno (X, Y, RB) o un calcio (A, B, RT). Puoi premere il tasto anche allo stacco. È consentito un solo attacco per salto. L’atterraggio interrompe il colpo. Per parare un attacco aereo tieni indietro in piedi.

I calci bassi si parano tenendo giù e indietro. Il pesante esegue una spazzata a 360° che, se va a segno, provoca caduta, 18 tick a terra e rialzata automatica. Durante questa sequenza il personaggio è protetto da altri colpi.

Per concatenare i jab accovacciati, tieni premuto giù e premi di nuovo il pugno leggero dopo un impatto o una parata. Tenere premuto il pugno non ripete l’attacco. Il pesante accovacciato di KKK è un montante anti-air. Il medio di KKK e il pesante di Slave colpiscono basso e richiedono la parata bassa.

Per i calci usa la fila numerica superiore. Durante uno scatto in avanti puoi premere un pugno o un calcio per interrompere subito lo scatto e iniziare l’attacco. Lo scatto all’indietro resta invariato. Chi manda a segno l’ultimo colpo rimane in primo piano anche al ritorno in guardia. Parate, colpi a vuoto e scambi simultanei conservano l’ordine precedente.

**F4** scambia i comandi dei due personaggi, anche sui controller, senza cambiare posizione. La barra indica le assegnazioni attuali. La scelta resta attiva cambiando stage. Nella scena di allenamento i pugni e i calci in piedi provocano reazioni e arretramento senza KO. Con F5 le capsule offensive attive sono rosse.

**F5** mostra o nasconde le fasce orizzontali delle hurtbox e i contorni delle capsule di entrambi i giocatori. Il giallo indica la testa, il fucsia il busto e il verde le gambe. La visualizzazione segue la sagoma dello sprite e usa le capsule del fotogramma corrente, modificabili con F7. Le collisioni restano basate sulle capsule.

Il gioco parte alla risoluzione nativa dello schermo. **F3** alterna la risoluzione nativa e 960×540. Il gioco resta a schermo intero e conserva la scelta quando cambi stage. Su schermi diversi da 16:9 la modalità 960×540 ritaglia i bordi per mantenere le proporzioni.

**F** attiva o disattiva la profondit? di campo mantenendo a fuoco il piano dei combattenti. **Tab** alterna Cotton Field e Mississippi Night (KKK). Il cambio riporta la camera al centro e conserva le impostazioni del CRT e dell?audio.

Trascinare lo scenario orizzontalmente con il tasto sinistro del mouse oppure tenere premuto 4 per guardare a sinistra e 6 per guardare a destra. Funzionano anche i tasti del tastierino numerico. Lo stage conserva tutta l'altezza e adatta la porzione visibile ai lati senza stirare l'immagine.

Il campo usa una camera prospettica a 30°. Usa −/+ o 2/8 del tastierino numerico per lo zoom. R ripristina la camera e i combattenti. C alterna il filtro CRT e M silenzia o riattiva l'ambiente. La panoramica automatica resta disattivata.

Per aggiornare solo il campo eseguire `node tools/cotton-stage.cjs`. Lo script legge il generatore della demo web, esporta geometrie, trasformazioni, ombre e dati delle animazioni e copia le texture e i loop in `game/generated/cotton/`. Godot usa questi file locali senza avviare il server. Gli shader e le animazioni in tempo reale sono in `game/cotton/`.

### Editor collisioni

Premere **F7** per aprire l'editor. F7 o Esc torna allo stage. Selezionare personaggio, mossa e tipo di capsula. Le frecce cambiano fotogramma e Spazio avvia la riproduzione. Trascinare il corpo per spostare la capsula, i cerchi bianchi per cambiarne gli estremi o quello giallo per il raggio. Canc elimina, Ctrl+Z annulla e Ctrl+S salva.

Come nel riferimento locale WEDOO, le coordinate sono espresse in celle alte 512 px. Le capsule iniziali sono approssimative. I file `game/data_overrides/manual-hitboxes.json` e `manual-hurtboxes.json` contengono le correzioni per personaggio, mossa e numero di frame sorgente. Una lista vuota disattiva le capsule di quel tipo sul frame. La scena arena usa le capsule al tick di impatto del pugno leggero. L'editor legge gli atlanti sorgenti del repository e mostra gli sprite, senza gli effetti o la regia delle Super.

Test dell'editor con `godot --headless --path game --script res://test_boxes.gd`.

Per rigenerare i dati dalla radice eseguire `node tools/game-data.cjs` con Python 3 e Pillow disponibili. La variabile `PYTHON` permette di scegliere l'interprete. Lo script esporta i preset delle 104 clip e prepara 60 atlanti con celle da 512 px per le mosse implementate. Le modifiche salvate solo nel browser non sono incluse. Per ricostruire gli atlanti da zero rimuovere soltanto le copie PNG interessate sotto `game/generated/` prima della rigenerazione.

Test della simulazione con Godot nel PATH tramite `godot --headless --path game --script res://test_fight.gd`.

## Struttura del repository

| Percorso | Contenuto |
|---|---|
| `KKK/` | Sorgenti `AutoSprite/` (con `selection.json`) e atlanti ritagliati `Trimmed/` (`.png` + `.json`). Contiene ancora vecchie cartelle di prova (`Idle/`, `Crouch/`, `Jump/`, `WalkForward/`, `WalkBackward/`) non usate dalla build attuale. |
| `Slave/` | Sorgenti `AutoSprite/` e atlanti ritagliati `Trimmed/` (`.png` + `.json`). |
| `demo-moves/` | Web app vanilla HTML/CSS/JS per anteprima mosse, shader CRT WebGL, VFX procedurali, editor frame data a 60 Hz e script di importazione/build. Include `assets/previews/` (atlanti ridotti a 1/3 per la modalità galleria). |
| `demo-stages/` | Demo 3D WebGL con parallasse reale (`engine3d.js`, stage `mississippi-night.js`) che integra gli sprite reali di `KKK` e `Slave`, camera dinamica, confronto con fondale neutro e filtro CRT condiviso da `demo-moves/`. |
| `REFERENCE PERSONAGGI/` | Reference grafiche del roster (`personaggi.psd`, `PNG/`, `FRONTALI/`, `PNG_FRONT/`). |
| `PNG-RESIZED/` | Sprite statici ridimensionati di riferimento (`KKK.png`, `Negro.png`). |
| `archivio-locale/` | Backup locale del vecchio prototipo (`prototipo-2026-12-19.zip`), escluso da Git tramite `.gitignore`. |

> **Git LFS** — Immagini (`.png`, `.webp`, `.tga`, `.exr`, `.hdr`), file `.psd`, sorgenti 3D (`.blend`, `.fbx`, `.glb`) e audio (`.ogg`, `.wav`, `.mp3`) sono tracciati con Git LFS (vedi [`.gitattributes`](.gitattributes)).

## Roster iniziale (104 clip)

| Personaggio | Clip | Special | Super |
|---|---:|---|---|
| **KKK** | 52 | `Purification`, `Hellfire`, `SpectralMarch`, `PhantomKick` | `Inferno` (LV1), `JudgmentDay` (LV2), `BurningCross` (LV3) |
| **Slave** | 52 | `ChainHook`, `ChainUppercut`, `IronCyclone`, `GroundBreaker` | `IronBarrage` (LV1), `Tempest` (LV2), `Unchained` (LV3) |

Le Super (e `WalkBackward`) riutilizzano gli atlanti esistenti in `Trimmed/` senza duplicare memoria texture.

## Archivio mosse e pipeline (`demo-moves/`)

`demo-moves/` non usa bundler né dipendenze npm: richiede solo **Node.js** per build e test e **PowerShell su Windows** (`System.Drawing`) per il ritaglio degli spritesheet e le anteprime.

### Visualizzatore ed editor frame data

Avvia `node demo-server.cjs` dalla radice e apri il [roster](http://127.0.0.1:5511/demo-moves/#roster).
La sezione [Per mossa](http://127.0.0.1:5511/demo-moves/#moves) confronta i combattenti. Le gallerie [Special](http://127.0.0.1:5511/demo-moves/#specials) e [Super](http://127.0.0.1:5511/demo-moves/#supers) raggruppano le tecniche per personaggio. Da [Stage 3D](http://127.0.0.1:5511/demo-moves/#stages) si accede alle scene interattive.

Dentro `demo-moves/`, `assets/` contiene anteprime e illustrazioni cinematografiche, `audio/` gli effetti WAV, `scripts/` gli strumenti di importazione e test, `reports/` le verifiche visive. Le categorie sono definite in `move-groups.js`.

Aprire [`demo-moves/index.html`](demo-moves/index.html) tramite un server HTTP locale (es. `npx serve .` o `python -m http.server` dalla root del repository) e navigare a `/demo-moves/`:
- Riproduzione con play/pausa, avanzamento fotogramma per fotogramma, velocità (`0.25×`–`2×`), specchiatura, cambio sfondo e filtro CRT WebGL.
- VFX procedurali per parate, impatti/sangue, special e Super.
- Editor a **60 Hz** (`startup`, `active`, `recovery`, frame di impatto, hitstop/hold, fasi di salto `4 + 38 + 3` in stile SF6) con salvataggio in `localStorage` ed esportazione del catalogo completo in JSON (`fragmentation.moves.v1`).

### Comandi della pipeline

```powershell
# 1. Estrae, allinea e impacchetta gli atlanti da AutoSprite/ a Trimmed/ (Windows)
.\demo-moves\scripts\import.ps1 -Character KKK
.\demo-moves\scripts\import.ps1 -Character Slave

# 2. Genera le anteprime 1/3 (256 px/cella) in demo-moves/assets/previews/ (Windows)
.\demo-moves\scripts\previews.ps1 -Character KKK
.\demo-moves\scripts\previews.ps1 -Character Slave

# 3. Valida gli atlanti e rigenera demo-moves/catalog.js
node demo-moves/scripts/build.cjs

# 4. Esegue la suite di test su timing, super e frame data (104 clip)
node demo-moves/scripts/timing.test.cjs
```

## Note per l'importazione in Godot 4

- **Camminata**: importare una sola animazione ciclica `WalkForward` da `KKK/Trimmed/` e `Slave/Trimmed/`. In avanzamento riprodurla in ordine normale, in arretramento (`WalkBackward`) al contrario. Se il combattente cambia direzione durante il passo, invertire la velocità mantenendo il fotogramma corrente; lo sprite resta rivolto verso l'avversario. Escludere le vecchie cartelle di prova in `KKK/` (`WalkBackward/`, `WalkForward/`, `Idle/`, `Crouch/`, `Jump/`).
- **Dati mosse**: usare lo schema JSON `fragmentation.moves.v1` esportato da `demo-moves/timing.js`, che include già `texture`, `region`, `at_tick`, `duration_ticks`, `phase`, `impact_tick`, `landing_tick`, `hits`, `on_hit`, `follow_up`, `flip_x` e `offset_y`.
- **Archivio del vecchio prototipo**: `archivio-locale/prototipo-2026-12-19.zip` conserva le vecchie prove Blender, gli sprite precedenti, entrambe le demo e gli script. Per consultarlo, estrarlo in una cartella separata.

## Riferimento tecnico (WEDOO)

Il riferimento tecnico locale è `F:\Personali\wedoo-fighters-godot`. Leggere prima `README.md`, `GODOT_HANDOFF.md` e i test effettivi, mantenendo Fragmentation indipendente dalle sue cartelle e dai suoi roster. Percorsi relativi alla sua cartella `game/`:

| Area | Riferimenti | Scelta per Fragmentation |
|---|---|---|
| Input e tempi | `scripts/fighter/input_buffer.gd`, `combat_timing.gd` | Riprodurre comandi relativi al lato, finestre di input e regole di parata con test a 60 tick/s. |
| Combattimento | `scripts/fighter/fighter.gd`, `scripts/match/match_scene.gd` | Dividere responsabilità tra movimento, esecuzione mosse, risoluzione dei colpi e round. Tenere le eccezioni dei personaggi fuori dal codice comune. |
| Collisioni | `scripts/fighter/hitbox_capsule.gd`, `hurtbox_rig.gd`, `scripts/ui/hitbox_editor.gd` | Portare la visualizzazione fotogramma per fotogramma e il salvataggio delle correzioni. Usare coordinate locali coerenti con il piede di appoggio e lo specchio. |
| Dati | `scripts/core/data_loader.gd`, `data_overrides/` | Definire un manifest locale per personaggio a partire da `fragmentation.moves.v1`. Separare dati generati e correzioni manuali. |
| Atmosfera | `scripts/stage/`, `scripts/vfx/`, `scripts/core/audio_manager.gd` | Studiare i dettagli ambientali di Porta Palazzo e Porta Susa. Creare scenografie, suoni e una regia originali. |
| Verifica | `tests/combat_timing.tscn`, `combo_pace.tscn`, `gameplay_regressions.tscn`, `super_finish.tscn` | Trasformare i casi rilevanti in prove indipendenti, comprese inversione dei lati e conclusione del round durante una super. |

## Direzione grafica

- **Personaggi**: preservare silhouette, espressioni, pennellate e pieghe delle reference. Verificare sempre la leggibilità alla scala effettiva di gioco.
- **Primo stage candidato**: un tetto urbano dopo la pioggia, al crepuscolo. Separare cielo e skyline, edifici intermedi, piano del combattimento e dettagli vicini alla camera. Mantenere leggibile il centro dietro ai combattenti e usare una sola azione ambientale riconoscibile (es. un treno in transito) per dare ritmo alla scena.
- **Luce e impatti**: differenziare colpo leggero, pesante, parata e contrattacco con forma, durata e suono. Riservare rallentamenti e movimenti di camera più ampi alle Super e al KO. Prevedere intensità ridotta per lampi e vibrazioni.
- **Regola di confronto**: riprendere lo stesso scambio a camera fissa, prima con fondale neutro e poi con tutti gli effetti. Se si perde la lettura di un pugno o di una parata, ridurre contrasto o movimento del fondale e rivedere la durata degli effetti.

## Piano di lavoro

| Fase | Stato | Lavoro | Criterio di completamento |
|---|---|---|---|
| 0 · Preproduzione e spritesheet | **Completata** (per `KKK` e `Slave`) | Scelta dei primi due combattenti, pipeline `AutoSprite -> Trimmed`, viewer/editor `demo-moves/`, frame data 60 Hz e VFX di riferimento per normali, special e Super. | Atlanti validati (`build.cjs`) e test di timing verdi (`timing.test.cjs`, 104 clip). |
| 1 · Base giocabile (Godot 4) | **Prototipo disponibile** | Simulazione 2D a 60 tick/s, input locale, cambio lato, limiti arena, salto, parata, colpo e reset. | Il test confronta 180 tick a cadenze simulate di 30, 60 e 120 FPS. Da verificare i controller fisici. |
| 2 · Importazione sprite e collisioni | In attesa | Importer Godot 4 per `fragmentation.moves.v1` e atlanti `Trimmed/`, pivot e piedi stabili, hitbox/hurtbox frame per frame con override persistenti, eventi audio e VFX. | Importazione ripetibile senza perdere le correzioni manuali; misurata memoria texture. |
| 3 · Prova visiva | In attesa | Costruzione del tetto con parallasse, illuminazione, HUD essenziale, shader CRT opzionale e impatti. Applicazione della regola di confronto. | Registrazione di 20 s leggibile sia a 16:9 sia a 16:10; 60 FPS stabili (budget ≤ 16,7 ms/frame) anche durante le Super. |
| 4 · Primo incontro completo | In attesa | `KKK` vs `Slave` con attacchi alti/bassi, presa, special, Super LV1–LV3, danni, barra, timer, caduta, KO, selezione e rivincita. | Due giocatori completano tre incontri consecutivi con tastiera e pad; testati angoli, cambio lato, parate, combo e KO durante una Super. |
| 5 · Espansione | In attesa | Allenamento, CPU, nuovi personaggi dalle `REFERENCE PERSONAGGI/` e nuovi stage in piccoli gruppi. | Ogni aggiunta supera la suite di test comuni e rispetta i budget di rendering. |
