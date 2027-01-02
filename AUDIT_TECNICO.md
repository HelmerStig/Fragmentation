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

### 1. Generatore degli atlanti — pubblicato e verificato in Godot

Export pubblicato con **167 mosse e 172 atlanti**. Godot 4.7.2 ha caricato tutte le texture alle dimensioni previste. Le 106 mosse originali coincidono campo per campo. Ai 168 fogli della prima prova si aggiungono quattro dipendenze dirette di throws.gd. Superati i test delle prese, 880 casi della matrice e 360 casi di pressione su KKK e Slave.

Il [confronto iniziale](benchmarks/atlas-deltas.csv) registra per 99 fogli il numero di componenti diversi, il massimo scarto e la somma degli scarti assoluti a 8 bit. In 87 casi cambiano anche alfa e colori premoltiplicati. Per evitare regressioni [atlas-baseline.json](tools/atlas-baseline.json) identifica le coppie sorgente e PNG già distribuite tramite SHA-256. I 103 PNG preesistenti sono rimasti identici. Le sorgenti modificate vengono rigenerate. Se manca un PNG storico, recuperarlo da Git per mantenere la resa originale. I 69 nuovi PNG coincidono con la prova isolata.

| Comando | Effetto |
|---|---|
| `node tools/game-data.cjs --check` | Controlla riferimenti e regioni sorgente senza generare file |
| `node tools/game-data.test.cjs` | Testa dipendenze, errori, pubblicazione e ripristino |
| `node tools/game-data.cjs --preview` | Genera in una nuova cartella isolata sotto game |
| `node tools/game-data.cjs --atlases-only` | Pubblica PNG e manifesto nel gioco senza rigenerare audio e stage |
| `node tools/game-data.cjs` | Export completo, inclusi stage e audio |

Il manifesto viene sostituito per ultimo. In caso di errore di scrittura gestito il generatore ripristina i file precedenti. Un arresto improvviso del processo può richiedere recupero manuale dalla cartella temporanea.

#### Diagnosi iniziale prima della correzione

[tools/game-data.cjs](tools/game-data.cjs), righe 4–23, scrive il manifesto prima di produrre gli atlanti. Filtra la texture principale per nome e aggiunge a mano risorse di KKK e Slave. Le dipendenze dei singoli frame possono quindi sfuggire al filtro.

Ho simulato la selezione senza sovrascrivere il gioco. Unendo `texture` e `frames[].texture` risultano **54 PNG distinti** di Nazy, tutti presenti in `Nazy/Trimmed` per circa 223 MiB su disco. Il filtro ne seleziona 38. Restano esclusi questi 16 fogli, elencati senza estensione.

| Gruppo | Fogli esclusi |
|---|---|
| Prese e difesa | BackThrow, FrontThrow, DriveImpact, Guard360 |
| Special | FinalWarning, HellsBreath, HellsBreathMedium, HellsBreathHeavy, ToxicCurtain |
| Super | FiringSquad, ToxicDominion, DominionCast, DominionBash, DominionShoulder, TotalWar, TotalWarCap |

Il conteggio non copre risorse esterne al manifesto come `GrabbedByNeck.png`, effetti e illustrazioni cinematiche. La proiezione perde anche il valore numerico `on_hit = 4` di DriveImpact per KKK e Slave. Verificare il comportamento in assenza del campo prima di accettare la differenza.

- [x] Raccogliere dipendenze per clip e frame e fogli esterni delle prese. Testare la mancanza di un foglio.
- [x] Verificare [atlases.py](tools/atlases.py) con Python 3.14 e Pillow 12.3.0.
- [x] Generare in isolamento, confrontare le 106 clip e verificare il caricamento in Godot.
- [x] Verificare gli scarti, preservare i PNG storici e pubblicare gli atlanti nel gioco.

### 2. Roster interno — tre profili, due giocatori

[fight.gd](game/fight.gd) registra i tre profili e controlla le clip obbligatorie in debug. [Nazy](game/combos/nazy.gd) usa valori iniziali di danno e combo da bilanciare. Il selettore delle collisioni segue il registro. Nazy resta fuori dal menu VS.

- [x] [Matrice dei normali](game/test_roster.gd) superata con 864 casi fra centro e angolo, colpo, guardia e mancanza di contatto, entrambi i lati e i due ruoli.
- [x] [Quattro incontri su Cotton Field](game/test_roster_stage.gd) completati in modalità headless con avversario passivo, intro silenziata, avanzamento, pugno leggero e KO fino alla vittoria.
- [x] Definire hitbox e hurtbox per i 18 normali di Nazy in [capsules.gd](game/capsules.gd). Verificati i fotogrammi di inizio attivit? e le collisioni simulate. Nazy ? disponibile anche nell?editor.
- [x] Estendere le prove di Shatter, Surge, Deflect, Perfect Deflect, Overload e Wall Crush ai quattro abbinamenti con Nazy, oltre a KKK contro Slave. Lo scatto ordinario di Nazy dura 28 tick.
- [x] Integrare le due prese di Nazy e le reazioni alle prese degli altri personaggi. [Test prese](game/test_throws.gd) con 200 casi su cinque coppie ordinate, inclusi angoli, interruzione e cambio lato. Su Cotton Field verificati 16 casi con caricamento dei fogli, limiti dei fotogrammi, danno e recupero.
- [ ] Verificare in tempo reale la sovrapposizione delle mani nelle prese e le transizioni fra pose. Le prove su stage sono headless e non includono ascolto o valutazione visiva del rendering.
- [x] Integrare le tre special nelle nove varianti di potenza. [Test di combattimento](game/test_nazy_specials.gd) superato su 192 casi con input, tempi di impatto, parata, Deflect, interruzione, colpi a vuoto e anti-air. [Verifica grafica su Cotton Field](game/test_special_stage.gd) con driver Windows e [anteprima delle nove varianti](benchmarks/nazy-specials.png). Collegate le tre voci esistenti. Restano da bilanciare danni e portate e da valutare il mix audio.
- [ ] Collegare le super di Nazy prima di abilitarlo nel menu pubblico.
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

1. Completato — export, controllo DriveImpact e import degli atlanti.
2. Completati gli incontri interni su Cotton Field. Proseguire con la verifica visiva e le tecniche dedicate.
3. Completare super, CPU e fine round. Estendere i test di pressione a Nazy prima di abilitarlo nel menu.
4. Verificare le sei coppie nel menu, integrare lo stage e l'audio, ripetere benchmark ed export Windows.
