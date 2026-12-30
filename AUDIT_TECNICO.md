# VICEBOUND — Audit tecnico del 30 dicembre 2026

> **Aggiornamento dopo l'audit** — Aggiunte in Demo Moves le sei animazioni di Nazy. Il catalogo ora contiene 61 voci per Nazy e 165 complessive. I conteggi e la simulazione dell'export sotto si riferiscono alla fotografia precedente. Ripetere la verifica delle dipendenze prima dell'integrazione Godot.

Base esaminata `d0e01bc` con modifiche locali, Godot 4.7.2 su Windows. Avvio da [project.godot](game/project.godot) tramite `boot.tscn`. L'audit riguarda il percorso dalle demo web alla build giocabile.

**Decisione consigliata — mantenere Nazy fuori dalla selezione pubblica finché il generatore e le regole di combattimento non superano i controlli sotto.** KKK e Slave superano i test eseguiti. Per Nazy esistono 55 voci nella demo, zero nel manifesto di gioco. Le sole occorrenze del nome negli script e nelle scene Godot sono i collegamenti al ritratto in HUD e pausa.

## Confronto tra demo e gioco

| Indicatore | KKK | Slave | Nazy |
|---|---:|---:|---:|
| Voci in [Demo Moves](demo-moves/catalog.js), incluse varianti virtuali | 52 | 52 | 55 |
| Clip in [moves.json](game/generated/moves.json) | 53 | 53 | 0 |
| Chiavi in [manual-hitboxes.json](game/data_overrides/manual-hitboxes.json) | 213 | 120 | 0 |
| Regole combo dedicate e selezione VS | Sì | Sì | No |
| Ritratto in HUD e pausa | Sì | Sì | Sì, locale |

I conteggi usano unità diverse. Il manifesto attuale contiene 106 clip. La proiezione dell'export ne produce 161 includendo le aggiunte del generatore. Le correzioni manuali delle hurtbox sono vuote per tutti e tre. Questo dato da solo non misura la copertura delle collisioni di base.

## P0 — Blocchi per un incontro con Nazy

### 1. Il generatore pubblica dati incompleti

[tools/game-data.cjs](tools/game-data.cjs), righe 4–23, scrive il manifesto prima di produrre gli atlanti. Filtra la texture principale per nome e aggiunge a mano risorse di KKK e Slave. Le dipendenze dei singoli frame possono quindi sfuggire al filtro.

Ho simulato la selezione senza sovrascrivere il gioco. Unendo `texture` e `frames[].texture` risultano **54 PNG distinti** di Nazy, tutti presenti in `Nazy/Trimmed` per circa 223 MiB su disco. Il filtro ne seleziona 38. Restano esclusi questi 16 fogli, elencati senza estensione.

| Gruppo | Fogli esclusi |
|---|---|
| Prese e difesa | BackThrow, FrontThrow, DriveImpact, Guard360 |
| Special | FinalWarning, HellsBreath, HellsBreathMedium, HellsBreathHeavy, ToxicCurtain |
| Super | FiringSquad, ToxicDominion, DominionCast, DominionBash, DominionShoulder, TotalWar, TotalWarCap |

Il conteggio non copre risorse esterne al manifesto come `GrabbedByNeck.png`, effetti e illustrazioni cinematiche. La proiezione perde anche il valore numerico `on_hit = 4` di DriveImpact per KKK e Slave. Verificare il comportamento in assenza del campo prima di accettare la differenza.

- [ ] Raccogliere tutte le dipendenze per clip e frame più una lista esplicita di risorse esterne. Aggiungere un test che fallisca se manca anche un solo foglio.
- [ ] Verificare Python e Pillow per [atlases.py](tools/atlases.py). Nell'ambiente è emerso solo l'alias WindowsApps di Python. L'esecuzione completa resta da provare.
- [ ] Generare in una directory temporanea, verificare scala e coordinate dopo il ridimensionamento da 768 a 512, confrontare le 106 clip esistenti e pubblicare insieme manifesto e atlanti solo a controlli superati. Tenere separata la rigenerazione audio.
- [ ] Importare in una copia pulita del progetto e caricare ogni texture con Godot. Criterio minimo per il catalogo attuale di Nazy — 54 su 54, nessun riferimento irrisolto, nessuna variazione ingiustificata per KKK e Slave.

### 2. Il combattimento presuppone due identità

[fight.gd](game/fight.gd), righe 27–69, 128 e 241–374, usa tabelle per special, combo, parate e super con due soli personaggi. Alcuni percorsi indicizzano direttamente per ID, altri assegnano il comportamento di Slave per esclusione. Inserire un terzo ID nella selezione rischia errori a runtime o mosse errate. È un rischio dedotto dal codice, ancora da riprodurre in un incontro con Nazy.

- [ ] Definire un registro dei combattenti con ID, mosse, regole combo, ritratto e risorse obbligatorie. Validarlo prima del caricamento. Separare i due posti giocatore dalla dimensione del roster.
- [ ] Provare prima Nazy contro ciascun avversario su uno stage esistente, invertendo i lati. Verificare movimento, orientamento, salto, guardia alta e bassa, reazioni, atterraggio, rialzo e tutti i 18 normali.
- [ ] Verificare hitbox e hurtbox per avvio, attività e recupero con [boxes.gd](game/boxes.gd). Estendere il selettore dell'editor e aggiungere correzioni dove servono.
- [ ] Portare Shatter, Surge, Deflect, Perfect Deflect, Overload e Wall Crush. In [combat-clips.js](demo-moves/combat-clips.js) la funzione `addNazyFracture` adatta il modello di Slave. Controllare costi, finestre, blocco e recupero nel motore.
- [ ] Estendere [throws.gd](game/throws.gd) usando [paired.js](demo-moves/paired.js) come riferimento. Provare entrambe le prese con Nazy attaccante e vittima, anche all'angolo. Controllare aggancio, cambio lato, rilascio e ritorno al controllo.
- [ ] Aggiornare [cpu_controller.gd](game/cpu_controller.gd) e [cinema.gd](game/cinema.gd). Verificare che ogni azione CPU sia legale e che lo zoom coinvolga anche lo scenario.

## P1 — Mosse e presentazione

### Specifiche da trasferire dalla demo

| Mossa | Input relativo alla direzione di marcia verso l'avversario | Riferimento visivo |
|---|---|---|
| Final Warning | ↓↘→ + pugno | Tre intensità |
| Toxic Curtain | ↓↙← + pugno | Latta, nube e dissoluzione in particelle |
| Hell’s Breath | →↓↘ + pugno | Angoli di 35°, 55° e 75° |
| Firing Squad | ↓↘→ + X e Y | 90 tick, 7 impatti |
| Toxic Dominion | ↓↘→ + A e B | 180 tick, 9 impatti |
| Total War | ↓↘→ + Y e RB | 354 tick, 6 impatti, 11 fotogrammi chiave |

Tempi delle super a 60 Hz, esclusa la carica di 500 ms. Gli impatti visivi non determinano automaticamente il danno. Per ciascuna mossa verificare colpo a segno, parata, colpo a vuoto, interruzione, Deflect, cancellazioni e combo aeree. Verificare consumo di 1, 2 e 3 barre e rifiuto con energia insufficiente. Per Total War provare anche l'illustrazione `demo-moves/assets/total-war.png` e il ripristino della camera su ogni stage.

### Selezione, round e modalità

- [ ] In [versus_select.gd](game/versus_select.gd) sostituire i calcoli binari `1 - arena` e `1 - picks[side]` e i cicli fissi sulle opzioni. Conservare il divieto di duplicati e l'avvio con un clic. Verificare le sei coppie ordinate distinte. I test interni con personaggi uguali restano utili per il motore.
- [x] Generare e importare in Demo Moves `Intro`, `KO`, `TimeOver`, `Victory01`, `Victory02`, `Victory03` per Nazy.
- [ ] Collegare le sei clip alla selezione e alle sequenze di inizio e fine incontro in Godot. Verificare [round_finale.gd](game/round_finale.gd) e [victory_screen.gd](game/victory_screen.gd).
- [ ] Aggiungere frasi di sfida e vittoria per entrambi i versi degli abbinamenti. Verificare guida, tutorial, allenamento, debug, cambio CPU, disconnessione controller e rivincita. Mantenere il prologo Story Slave contro KKK finché non viene definito un percorso per Nazy.

### Stage e audio

- [ ] Portare [Warfront Dusk](demo-stages/stages/warfront-dusk.js) e i fari shader della demo in una scena Godot. [boot.gd](game/boot.gd), righe 63–70, e [tools_menu.gd](game/tools_menu.gd) gestiscono Cotton Field e Mississippi. Integrare caricamento, anteprima e selezione indipendente dal personaggio. Provare 6 coppie × 3 stage, comprese le super fuori dallo stage di origine.
- [ ] Audio in lavorazione separata. Al controllo erano presenti 12 WAV `voice-nazy*`, due varianti per breath, effort, gasp, hurt, ko e power. Nessuna voce Nazy in `motion-audio.json`. Dopo la consegna verificare associazioni, frasi in [intro.gd](game/intro.gd), mix in [motion_audio.gd](game/motion_audio.gd) e musica dello stage. Nessun ascolto o rigenerazione audio in questo audit.

## P1 — Riproducibilità della build

Il primo test HUD ha fallito il caricamento del nuovo PNG in [hud.gd](game/hud.gd) e [pause_menu.gd](game/pause_menu.gd). L'import standard ha risolto il problema locale. [avvia-gioco.cmd](avvia-gioco.cmd) controlla la presenza della directory degli import, insufficiente quando una cache esistente è incompleta.

- [ ] Versionare insieme i riferimenti, `game/generated/portrait-nazy.png` e il relativo `.import`, entrambi ancora fuori da Git al controllo. Evitare di versionare la cache `.godot`.
- [ ] Eseguire import prima dei test e dell'export. Provare sia un checkout pulito sia una cache precedente all'aggiunta del PNG. L'import locale ha prodotto anche metadati per asset audio presenti nel workspace.
- [ ] Rigenerare e provare lo ZIP Windows in una cartella separata dopo l'integrazione. L'archivio del 29 dicembre non è stato validato. Controllare inclusione dei JSON, avvio, incontro, pausa, fine round e ritorno al menu.

## Verifiche eseguite

| Controllo | Esito e limite |
|---|---|
| `node demo-moves/scripts/timing.test.cjs` | Superato su 159 voci di catalogo |
| `node demo-moves/scripts/fracture.test.cjs` | Superato, incluse prese abbinate e Fracture di Nazy nella demo |
| 37 script Godot `test_*.gd` | 34 verifiche funzionali headless, 2 confermate con driver grafico Windows, 1 benchmark grafico |
| `test_move_matrix.gd` e `test_pressure.gd` | 880 e 360 casi rispettivamente, zero errori su KKK e Slave |
| `test_foreground.gd` e `test_menu.gd` | Entrambi OK con OpenGL. In headless il primo attendeva il disegno fino al limite, il secondo segnalava due errori di texture del driver simulato |

Per ripetere una verifica dalla radice con PowerShell, controllare il messaggio finale di successo oltre al codice di uscita. Il limite di frame può terminare un test prima delle asserzioni.

```powershell
$godot = 'C:\Program Files (x86)\Godot_v4.7.2-stable_win64_console.exe'
& $godot --headless --path game --import
& $godot --headless --path game --quit-after 3600 --script res://test_move_matrix.gd
& $godot --path game --quit-after 3600 --script res://test_menu.gd
& $godot --path game --quit-after 3600 --script res://test_foreground.gd
```

Il sandbox ha segnalato avvisi sui certificati di sistema e sul salvataggio delle preferenze dell'editor. I test funzionali sono stati verificati dopo l'import. Restano esclusi controller fisici, valutazione visiva di ogni frame, partite Godot con Nazy e prova della distribuzione.

### Prestazioni di riferimento

[CSV completo con 16 misure](benchmarks/audit-2026-12-30.csv) ottenuto con una copia di [test_performance.gd](game/test_performance.gd) modificata solo nella destinazione del CSV. RTX 2060, OpenGL Compatibility. Il motore ha registrato **1920×1200** malgrado la richiesta di 1280×720.

| Combattimento con CRT | FPS arrotondati | 95° percentile del tempo per frame | Memoria texture |
|---|---:|---:|---:|
| Mississippi | 60 | 16,695 ms | 2.422 MiB |
| Cotton Field | 60 | 16,727 ms | 2.402 MiB |

Con e senza CRT il combattimento riporta 60 FPS arrotondati. Entrambi i percentili con CRT superano di poco i 16,667 ms disponibili a 60 Hz. Il conteggio `over_budget` è sensibile a scarti minimi. Il picco texture nelle prove è 2.440 MiB. Questi dati non dimostrano margine per ulteriori atlanti. Ripetere a risoluzione effettiva identica con Nazy, durante Total War e dopo più cambi di stage per rilevare risorse trattenute.

## Ordine di lavoro consigliato

1. Correggere e testare l'export in isolamento, con controllo delle regressioni di DriveImpact e import pulito.
2. Ottenere un incontro interno completo contro KKK e Slave su uno stage esistente, con controlli e collisioni verificati da entrambi i lati.
3. Completare prese, special, super, CPU e fine round. Estendere matrice e test di pressione a Nazy prima di abilitarlo nel menu.
4. Verificare le sei coppie nel menu, integrare lo stage e l'audio, ripetere benchmark ed export Windows.
