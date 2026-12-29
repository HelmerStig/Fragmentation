# Fragmentation — stato di KKK e Slave

Analisi del 29 dicembre 2026 sulla copia di lavoro locale, incluse le modifiche in corso.

**Il menu principale e il combattimento locale sono giocabili.** Restano da verificare i controller fisici, il bilanciamento e la versione esportata.

Il traguardo segue il [README](README.md) e comprende un incontro locale, due combattenti e almeno uno stage rifinito. Il piano nel README è arretrato rispetto al codice, soprattutto per collisioni, HUD, prese e Super. CPU completa, online, altri combattenti e nuovi fondali restano fuori da questa verifica.

## Come provare oggi un incontro

1. Avviare `avvia-gioco.cmd` e premere un tasto o un pulsante. Navigare con le frecce o il pad, confermare con Invio o A e tornare indietro con Esc o B.
2. In **1P VS 2P** scegliere i due combattenti e confermare entrambi. Selezionare l'arena e confermare per avviare la schermata VS. Vince chi conquista due round.
3. **Story Mode** propone un prologo giocabile con Slave contro KKK. **Guide** apre le anteprime animate. **Allenamento** avvia Training. **Debug** ripristina il percorso originale con Mississippi Night e scorciatoie. **Opzioni** gestisce audio e CRT per la sessione. Il menu di pausa consente di tornare al menu principale.
4. Dopo l'annuncio del vincitore scegli **Rematch**, **Character Select**, **Stage Select** o **Main Menu**. Usa su e giù e conferma con Invio o A. R o Start riavvia a ruoli invariati. F4 o Y riavvia scambiando i comandi.

### Schermata di vittoria

La [schermata finale](game/victory_screen.gd) mostra il vincitore, il punteggio dei round, i colpi, i danni effettivi inflitti, la combo più lunga e la vita residua nell'ultimo round. Il tema originale dura sette secondi e suona una volta. La scelta dello stage conserva i personaggi. Entrambe le selezioni mantengono il lato e la difficoltà della CPU e riaprono il percorso Versus.

Il voto parte da 80 punti. Ogni round perso costa 10 punti e ogni 4 danni subiti circa un punto. La combo migliore aggiunge 4 punti per colpo fino a 20. Le soglie sono S da 90, A da 75, B da 60, C da 45 e D sotto 45. Sono valori iniziali da bilanciare.

### Selezione Versus

**The Last Arena** è la scena 3D dedicata alla scelta dei combattenti e alla schermata VS. I personaggi usano gli atlanti originali su una pedana metallica con riflessi e ombre di contatto. Alla conferma si accendono i cerchi al neon sotto i piedi. La [scena](game/last_arena/stage.gd) lascia spazio alle anteprime di Mississippi Night e Campo di cotone durante la scelta dello stage di combattimento.

| Azione | Tastiera | Pad |
|---|---|---|
| Scelta e conferma P1 | A / D e Z | Sinistra / destra e A |
| Scelta e conferma P2 | ← / → e U | Secondo pad oppure stesso pad dopo la prima conferma |
| CPU disattivata, P2 o P1 | C | X |
| Livello CPU da 1 a 5 | G | Y |
| Arena | ← / → e Invio | Sinistra / destra e A |
| Annulla | Esc | B |

In Versus locale, con un solo pad collegato all’avvio, il pad controlla P1 e il secondo giocatore può usare le frecce e i tasti U/O/P, 7/8/9, K e L. Con la CPU attiva il pad singolo controlla il giocatore umano. Entrambi i set di tasti restano disponibili per la partita con tastiera condivisa.

Con due pad, scollegarne uno lascia l'altro al suo giocatore. La [gestione dei dispositivi](game/local_pads.gd) conserva le assegnazioni tra selezione, incontro e rivincita. Se si scollegano entrambi, il gioco prova a riconoscerli dal modello. Due pad dello stesso modello possono risultare indistinguibili e vengono riassegnati in ordine di riconnessione.

Ogni personaggio è disponibile una sola volta. Prima della conferma cambiare personaggio scambia le due assegnazioni. Dopo la prima conferma il secondo giocatore può confermare il combattente rimasto oppure annullare con Esc o B. La regola vale anche per la CPU. Le conferme usano le voci di intro disponibili. La schermata VS usa la chiamata Fight dell'annunciatore. Le anteprime delle arene usano le immagini del loader con uno zoom animato.

La [CPU](game/cpu_controller.gd) reagisce alle azioni visibili e ai proiettili. KKK alterna Purification e ingressi con Spectral March e Phantom Kick. Slave usa Chain Hook per avvicinare il rivale e può proseguire con Chain Uppercut. Entrambi tentano prese contro una guardia prolungata.

Il tempo di reazione di base scende da 19 a 4 fotogrammi sui cinque livelli. Dal livello 2 la CPU può proseguire una combo dopo un colpo a segno. Dal 3 usa le Super quando la barra e la mossa lo consentono. Dal 4 può usare Deflect e Surge.

Il [test CPU](game/test_cpu.gd) simula venti incontri con semi fissi, su entrambi i lati e con due configurazioni dell’arena. Controlla la conclusione degli incontri, i danni, le combo, le speciali e le Super. Prove mirate verificano parata alta, reazione ai proiettili, scelta tra catena e Ground Breaker e riserva di energia per Shatter.

### Audio degli stage e dei menu

**vicebound.mp3** accompagna in loop la schermata iniziale, il menu e la selezione di personaggi e arena. La musica si abbassa durante le voci e la schermata VS, poi sfuma al caricamento dello stage. Il volume segue la voce Musica in Opzioni.

Il [gestore audio](game/audio_director.gd) riproduce **kkk-stage.mp3** su Mississippi Night e **slave-stage.mp3** sul Campo di cotone. La musica parte con lo stage, continua tra i round, si abbassa in pausa e nelle Super cinematiche e sfuma a fine incontro. Guide lascia spazio alle anteprime senza avviare la colonna sonora dello stage.

In Opzioni, sinistra e destra regolano Musica e Suoni menu a passi del 5%. I livelli iniziali sono 65% e 75%. Godot salva i due valori in `user://audio.cfg`. Il [test audio](game/test_audio.gd) verifica i brani, il loop configurato, la continuità fra round, i volumi, la pausa e la rivincita.

## Cosa è già implementato

**Comandi e tutorial.** Premi T o R3 in Guide o in pausa per consultare i [comandi per pad e tastiera](README.md#avvio-del-prototipo). Le Super richiedono il quarto di luna in avanti e una coppia di pulsanti entro 3 frame anche nelle combo. Il [test degli input](game/test_commands.gd) copre entrambe le direzioni, l'ordine dei tasti, le finestre da 0 a 4 frame, il consumo di energia, Shatter, Deflect e Surge.

| Area | Riscontro nel progetto |
|---|---|
| Animazioni | 52 clip base per personaggio. [Generazione dati](tools/game-data.cjs) aggiunge DriveImpact a entrambi. Il [catalogo Godot](game/generated/moves.json) contiene 53 clip ciascuno, 106 totali. |
| Controlli | [Locomozione](game/locomotion.gd) con due set di tasti, supporto pad, movimento, scatto, salto, accovacciata e scambio dei controlli. |
| Combattimento | [Simulazione](game/fight.gd) a 60 tick/s, normali in piedi, basse e aeree, guardia, prese, reazioni, caduta e rialzata. Combo con cancellazioni, danno progressivamente ridotto e limiti ai colpi in aria. |
| Sistemi avanzati | [Drive](game/drive.gd), Rush, parata a tempo, esaurimento della barra e impatto contro la parete. Super con costo di 100, 200 o 300 in Match e [sequenze cinematiche](game/cinema.gd). |
| Incontro | [HUD](game/hud.gd), vita, barre, timer, conteggio vittorie, KO, doppio KO, tempo scaduto, pose finali e riavvio. |
| Presentazione | Campo di cotone e Mississippi Night, schermata di caricamento, effetti CRT, camera, effetti dei colpi, audio, intro e anteprima mosse in pausa. |
| Strumenti | Archivio web e frame data, [editor collisioni](game/boxes.gd), [capsule](game/capsules.gd) e correzioni dei dati. |

### Verifica specifica dei due combattenti

| Combattente | Special e continuazioni | Super in ordine LV1, LV2, LV3 | Prova manuale prioritaria |
|---|---|---|---|
| [KKK](game/combos/kkk.gd) | Purification, Hellfire, Spectral March, Phantom Kick | Inferno, JudgmentDay, BurningCross | Provare il proiettile alle tre velocità e l'uscita dal fumo col calcio premuto di nuovo, anche dopo un cambio lato. |
| [Slave](game/combos/slave.gd) | Chain Hook, Chain Uppercut, Iron Cyclone, Ground Breaker | IronBarrage, Tempest, Unchained | Confrontare pugno tenuto e seconda pressione durante il trascinamento. Verificare aggancio, posizione e rilascio vicino alla parete. |

## Esito delle verifiche del 29 dicembre

**Godot 4.7.2 — 31 test superati su 31 dopo le correzioni e le riesecuzioni.** La suite comprende comandi, abbinamenti, menu, combo, otto special, Super, cinematiche, prese, finali di round, HUD, pausa e transizioni tra scene. Il [test degli stage](game/test_foreground.gd) è stato eseguito con rendering OpenGL attivo. Anche Guide e tutorial sono stati verificati con il CRT attivo. Nei log headless compare un errore di accesso all'archivio certificati di Windows che non ha impedito le prove.

**Test editor corretto e rieseguito.** [test_boxes.gd](game/test_boxes.gd) verifica almeno 53 clip per combattente, chiavi univoche e presenza di StandingLightPunch e DriveImpact per entrambi. Usa una cartella temporanea in game/.godot per evitare problemi di scrittura nel profilo utente. Superati copia, annullamento, salvataggio, rilettura, ripristino e verifica delle collisioni.

**Archivio web.** Il comando `node demo-moves/scripts/timing.test.cjs` ha restituito `OK 104`. Le due clip DriveImpact vengono aggiunte nella generazione Godot, quindi i due conteggi sono coerenti.

Le prove automatiche non coprono una sessione reale con due persone, il bilanciamento, le prestazioni della build esportata o la leggibilità su schermi diversi.

## Lavoro residuo in ordine consigliato

- [x] Rivista la CPU per proiettili, Ground Breaker e Shatter. Dopo le correzioni a Purification e alla pressione al muro il [confronto](BILANCIAMENTO.md) su 1.000 incontri mostra il vantaggio maggiore di Slave al livello 2, con il 65% di vittorie.

### 1. Chiudere il percorso dei due giocatori

- [x] Aggiungere il menu principale con Versus, Allenamento e Debug. Verificato con [test_menu.gd](game/test_menu.gd) anche il ritorno al menu, il prologo, la guida e la CPU su entrambi i lati.
- [x] Selezione esclusiva di KKK e Slave, scelta arena e schermata VS. Le prove tecniche sugli incontri a specchio rimangono nel simulatore, fuori dal menu.
- [x] Aggiungere il ritorno alla scelta dei combattenti e dell'arena. Il [test di vittoria](game/test_victory.gd) verifica i quattro percorsi, le statistiche su due round, l'avvio del tema e l'azzeramento dei dati alla rivincita.
- [x] [Test del multiplayer locale](game/test_local_multiplayer.gd) superato in modalità headless e con il driver Windows. Godot ha rilevato un controller XInput. Eventi simulati hanno verificato tastiera condivisa, tastiera e pad, due pad, stick e grilletto, riconnessioni con ID cambiato, CPU sui due lati, selezione, comandi dopo lo scambio, nomi, ritratti, guida, vincitore e rivincita.
- [ ] Prova fisica con due persone. Scollegare prima P1 e poi P2 durante un round, verificare che il pad rimasto controlli sempre lo stesso personaggio, ricollegare e riprovare dopo lo scambio. Verificare anche la pressione simultanea di più tasti sulla tastiera reale.

### 2. Stabilizzare il combattimento

- [x] Correggere e rieseguire il test dell’editor collisioni.
- [x] [Verifica delle mosse](game/test_move_matrix.gd) superata in 880 scenari, 452 per KKK e 428 per Slave. Copre i due lati, centro e angolo, 18 normali per combattente, prese avanti e indietro, speciali a tre intensità, Super con controllo del costo e KO cinematografici di livello 3. Le combo da quattro colpi infliggono 27 danni per KKK e 24 per Slave in tutte e quattro le posizioni.
  - Il test distingue bersaglio fermo, guardia e attacco a vuoto. Le prese superano la guardia. Spectral March da sola non colpisce. Inferno e Tempest raggiungono il bersaglio a 1.024 unità, quindi alla distanza massima si verifica il contatto. La guardia cambia verso quando Inferno passa dietro l’avversario.
  - Purification poteva colpire anche all’apice del salto. La soglia verticale è scesa da 285 a 260 unità rispetto alle 280 del salto. Un salto in avanti sincronizzato supera la fiamma, mentre anticiparlo o ritardarlo di 16 tick nella prova causa un impatto.
  - Dalla radice del progetto eseguire `godot --headless --path game --script res://test_move_matrix.gd`. Il [registro CSV](game/.godot/move_matrix.csv) locale viene rigenerato a ogni esecuzione. La durata include il comando, le pause e l’attesa del recupero di entrambi o del KO.
- [x] [Pressione e recupero](game/test_pressure.gd) verificati in 360 scenari. Corretti il ciclo di pugni medi al muro e la perdita di Deflect sul primo tick utile dopo colpo, guardia o rialzata. Le 880 prove delle mosse e i test delle combo sono passati anche dopo la correzione.
- [ ] Provare con due giocatori le uscite dall’angolo, alternando prese e colpi. Verificare anche la gestione delle barre in sovraccarico e il vantaggio di Slave ai livelli 2 e 3 con semi diversi.
- [ ] Rigenerare gli asset in una copia pulita e confrontare pivot, piedi, collisioni e correzioni manuali prima e dopo. Aggiornare README e comandi di gioco.

### 3. Preparare una versione distribuibile

- [ ] Propongo Mississippi Night come primo stage da rifinire perché è già quello di avvio. Confrontare uno scambio di 20 secondi a effetti attivi e ridotti in 16:9 e 16:10. Controllare silhouette, leggibilità delle parate, HUD e lampi.
- [x] [Misure sulla RTX 2060](PRESTAZIONI.md) in 16:9 e 16:10, con e senza CRT. Verificati anche Super, KO e rivincite a 1920 × 1200. Dopo la compressione BC7 il massimo campionato per le texture passa da 7.711 a 2.550 MiB. Corretto il fotogramma di lancio di Unchained.
- [ ] Ripetere le misure nella build Windows con audio e VSync attivi. Controllare i picchi oltre 16,67 ms e la compatibilità BPTC su un altro PC.
- [x] Demo 0.1.0 Windows x64. Il [preset](game/export_presets.cfg) genera la cartella di distribuzione in `exports/VICEBOUND`. Lo [ZIP](exports/VICEBOUND-Demo-Windows-x64.zip) contiene EXE, PCK e [guida rapida](GUIDA_DEMO.txt). La copia estratta in una cartella temporanea ha aperto Versus, selezionato i personaggi e avviato la simulazione su entrambe le arene senza errori nel log. Per ripetere la verifica automatica usare `.\VICEBOUND.exe --verbose --log-file verifica.log -- --verify-demo` dalla cartella estratta.
- [ ] Provare lo ZIP su un secondo PC senza editor Godot, controllando compatibilità BPTC, audio, persistenza delle impostazioni e uscita manuale. L'eseguibile è privo di firma digitale.

**Criterio finale di accettazione.** Due persone avviano la build, scelgono i ruoli e concludono tre incontri consecutivi senza ricorrere ai comandi di sviluppo. Eseguono una rivincita a ruoli invariati e una a ruoli scambiati, poi tornano alla selezione. Ripetere la prova con tastiera e pad. Coprire anche tempo scaduto, doppio KO e KO da Super.
