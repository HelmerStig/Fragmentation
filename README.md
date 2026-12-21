# Fragmentation

Progetto in pausa dopo le prove di stile. La prossima versione partirà da un progetto Godot 4 pulito. La direzione scelta è un picchiaduro su piano 2D con combattenti disegnati e fondali con profondità 3D.

**Traguardo iniziale** — Due persone scelgono un combattente, giocano un incontro completo sullo stesso dispositivo e possono chiedere la rivincita. Un solo stage, curato fino alla qualità visiva prevista per il gioco. Il resto del roster viene dopo questa verifica.

## Camminata in Godot 4

Per KKK, importare una sola animazione ciclica `walk_forward` da `KKK/WalkForward/`. In avanzamento riprodurla in ordine normale, in arretramento riprodurla al contrario. Se il combattente cambia direzione durante il passo, invertire la velocità mantenendo il fotogramma corrente. Lo sprite resta rivolto verso l’avversario. Escludere la prova separata `KKK/WalkBackward/` dall’importazione.

## Da dove ripartire

- [Reference dei personaggi](<REFERENCE PERSONAGGI/PNG/>) contiene 29 immagini. Alcune sono varianti. Prima di assegnare gli identificativi, raggruppare le varianti e scegliere i due combattenti del primo incontro.
- Il riferimento tecnico locale è `F:\Personali\wedoo-fighters-godot`. Leggere prima `README.md`, `GODOT_HANDOFF.md` e i test effettivi. Usare il progetto come riferimento per comportamento e strumenti, mantenendo Fragmentation indipendente dalle sue cartelle e dai suoi roster.
- L'[archivio locale del prototipo](archivio-locale/prototipo-2026-12-19.zip) conserva le prove Blender, gli sprite, entrambe le demo, gli script, il vecchio README e le modifiche locali. È escluso da Git. Per rivederlo, estrarlo in una cartella separata. Per rigenerare gli sprite, affiancare la cartella delle reference al vecchio `game/`.
- Per il confronto visivo, aprire nell'archivio `assets_src/characters/droga_2d_godot.png`, `droga_2d_jab.png` e `droga_v4_godot.png`. La demo 2D animava un solo disegno articolato. Richiede pose nuove soprattutto per torsioni, mani e cambi di appoggio.

## Cosa riprendere da WEDOO

Percorsi relativi alla sua cartella `game/`. Le voci indicano cosa studiare quando si riparte. Nessun modulo è già stato importato.

| Area | Riferimenti | Scelta per Fragmentation |
|---|---|---|
| Input e tempi | `scripts/fighter/input_buffer.gd`, `combat_timing.gd` | Riprodurre comandi relativi al lato, finestre di input e regole di parata con test a 60 tick/s. |
| Combattimento | `scripts/fighter/fighter.gd`, `scripts/match/match_scene.gd` | Dividere responsabilità tra movimento, esecuzione mosse, risoluzione dei colpi e round. Tenere le eccezioni dei personaggi fuori dal codice comune. |
| Collisioni | `scripts/fighter/hitbox_capsule.gd`, `hurtbox_rig.gd`, `scripts/ui/hitbox_editor.gd` | Portare la visualizzazione fotogramma per fotogramma e il salvataggio delle correzioni. Usare coordinate locali coerenti con il piede di appoggio e lo specchio. |
| Dati | `scripts/core/data_loader.gd`, `data_overrides/` | Definire un manifest locale per personaggio. Separare dati generati e correzioni manuali. Evitare dipendenze dal sottomodulo WEDOO. |
| Atmosfera | `scripts/stage/`, `scripts/vfx/`, `scripts/core/audio_manager.gd` | Studiare i dettagli ambientali di Porta Palazzo e Porta Susa. Creare scenografie, suoni e una regia originali. |
| Verifica | `tests/combat_timing.tscn`, `combo_pace.tscn`, `gameplay_regressions.tscn`, `super_finish.tscn` | Trasformare i casi rilevanti in prove indipendenti, comprese inversione dei lati e conclusione del round durante una super. |

## Direzione grafica proposta

**Personaggi.** Preservare silhouette, espressioni, pennellate e pieghe delle reference. Usare un modello 3D quando aiuta a trovare le pose. Disegnare a mano i fotogrammi chiave di anticipo, contatto, estensione e recupero. Riservare il movimento per parti a respiro, capi d'abbigliamento e accessori. Verificare sempre alla scala effettiva di gioco.

**Primo stage candidato.** Un tetto urbano dopo la pioggia, al crepuscolo. Separare cielo e skyline, edifici intermedi, piano del combattimento e dettagli vicini alla camera. Usare insegne, vapore e pozzanghere con riflessi spezzati. Il centro dietro ai combattenti rimane leggibile. Una sola azione ambientale riconoscibile, per esempio un treno in transito tra i palazzi, dà ritmo alla scena.

**Luce e impatti.** Confrontare lo sprite originale con una versione dotata di maschere per pelle, stoffa e metallo, luce laterale e ombra ai piedi. Provare le mappe di normali su pochi fotogrammi prima di estenderle. Differenziare colpo leggero, pesante, parata e contrattacco con forma, durata e suono. Riservare rallentamenti e movimenti di camera più ampi alle super e al KO. Prevedere intensità ridotta per lampi e vibrazioni.

**Regola di confronto.** Riprendere lo stesso scambio a camera fissa, prima con fondale neutro e poi con tutti gli effetti. Se si perde la lettura di un pugno o di una parata, ridurre contrasto o movimento del fondale e rivedere la durata degli effetti.

## Piano di lavoro

| Fase | Lavoro | Quando passare oltre |
|---|---|---|
| 0 · Preproduzione | Scegliere due silhouette diverse, per esempio Droga e un avversario più massiccio. Preparare una tavola di scala, palette e tre inquadrature di gioco. Inventariare dipendenze e test WEDOO. | Approvati un fotogramma di guardia, un impatto e un KO alla dimensione di gioco. Definiti dispositivo di prova, comandi e proporzioni dello schermo. |
| 1 · Base giocabile | Nuovo progetto Godot, simulazione 2D a 60 tick/s, due sagome, input locale, cambio lato, limiti arena, salto, parata, colpo e reset. | Una sequenza di input registrata produce lo stesso esito a 30, 60 e 120 FPS di rendering. Nessuna dipendenza dal repository vicino. |
| 2 · Produzione di uno sprite | Completare per Droga guardia, passo avanti e indietro, pugno, parata e reazione. Definire atlante, durate in tick, pivot, ancore per mani e testa, zone di attacco e vulnerabilità, eventi audio e VFX. | Importazione ripetibile, piedi stabili, controlli frame per frame e correzioni conservate alla rigenerazione. Misurati tempo per mossa e memoria texture. |
| 3 · Prova visiva | Costruire il tetto, la camera con parallasse, l'illuminazione, l'HUD essenziale e gli impatti. Applicare la prova di confronto. | Registrazione di 20 secondi leggibile sia a 16:9 sia a 16:10. Verificati 60 FPS sul dispositivo scelto anche durante l'effetto più costoso, con budget di 16,7 ms per frame. |
| 4 · Primo incontro | Secondo lottatore, attacchi alti e bassi, presa, una speciale e una super a testa, danni, barra, timer, caduta, KO, selezione e rivincita. | Due giocatori completano tre incontri consecutivi con tastiera e pad. Testati angoli, scambio di lato, parate, combo e KO durante una super. |
| 5 · Espansione | Rivedere costi e qualità, poi aggiungere allenamento, CPU, personaggi e stage in piccoli gruppi. Pianificare build ed eventuali modalità ulteriori. | Ogni aggiunta supera le prove comuni, ha una scheda dei costi e mantiene i tempi di rendering concordati. |

## Prima sessione alla ripresa

1. Aprire le reference e le due catture di Droga. Scegliere il secondo personaggio e annotare perché la sua silhouette funziona contro la prima.
2. Avviare un incontro WEDOO e documentare il comportamento di un passo, un pugno parato e un contrattacco. Individuare i dati e i test corrispondenti.
3. Preparare le tre immagini della fase 0. Scegliere la resa che mantiene leggibili volto, mani e linea dei piedi.
4. Registrare le decisioni in una scheda di produzione. Stimare il roster solo dopo aver misurato la realizzazione di un set di mosse completo.

La scena di confronto, la conversione in massa delle reference e le modalità aggiuntive rimangono fuori dal primo traguardo.
