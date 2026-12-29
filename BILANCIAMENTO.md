# VICEBOUND · Bilanciamento KKK e Slave

## Risultati attuali dopo la modifica di Purification e della difesa in angolo

Su 1.000 incontri e 2.523 round, Slave vince il 56,3% delle partite. Il vantaggio maggiore è al livello 2 (65%). Al livello 5 KKK vince il 51%. Il salto può ora superare Purification. La quota di colpi a segno è scesa dal 91,0% all’86,4%. Non sono cambiati i danni, i costi o i tempi di recupero delle mosse.

| Campione con gli stessi semi | Vittorie KKK | Vittorie Slave | Purification a segno |
|---|---:|---:|---:|
| Dopo la revisione CPU | 458 | 542 | 2.038/2.240 |
| Dopo la modifica del salto su Purification | 437 | 563 | 1.874/2.169 |
| Dopo le correzioni in angolo e a Deflect | 437 | 563 | 1.874/2.169 |

Gli ultimi due campioni coincidono in tutti i campi registrati per ciascuna partita. La CPU raramente arriva al muro e il riepilogo non registra ogni comando. Per verificare la pressione servono anche le prove mirate seguenti.

### Prove riproducibili in angolo

Il [test di pressione](game/test_pressure.gd) esegue 360 scenari, con KKK e Slave in attacco da entrambi i lati. Per ripeterlo eseguire `godot --headless --path game --script res://test_pressure.gd`. I registri locali sono `game/.godot/pressure.csv` e `game/.godot/recovery.csv`.

- **296 prove di attacco.** Per 600 tick di simulazione si ripristinano gli HP del difensore a ogni fotogramma, senza azzerare stordimento e barre. Si ripetono i 12 normali a terra, quattro sequenze leggero-medio e una combo per personaggio. Dopo il primo contatto si provano difensore passivo, guardia bassa, Deflect e salto. In 24 prove aggiuntive l’attaccante ripete i comandi senza avanzare.
- **Spinta al muro.** Prima della correzione il pugno medio in piedi concatenava 27 colpi durante la prova, anche con la guardia premuta dopo il primo impatto. Ora la spinta che il muro impedisce al difensore viene trasferita all’attaccante sui normali a terra. Ripetendo il pugno medio senza avanzare la serie si ferma dopo sei contatti. Tornando a distanza ravvicinata tra i colpi, la guardia blocca 24 attacchi su 25 dopo aver subito il primo e Deflect intercetta 26 su 27. I conteggi differiscono perché la risposta cambia la distanza.
- **64 prove di recupero.** Deflect con LT o Y+B ora parte sul primo tick utile dopo colpo, parata e rialzata. Con barra di stordimento precaricata a 99, Dizzy dura 150 tick (2,5 s) senza comandi e 60 tick (1 s) premendo e rilasciando il pugno leggero a fotogrammi alterni.
- **Limiti.** Il massimo osservato nelle prove di pressione è otto colpi consecutivi. Contro un difensore passivo la sequenza di Slave può trattenere il rivale in reazioni, caduta e stordimento per 345 fotogrammi incluse le pause (5,75 s). Il difensore recupera il controllo. Avviare il salto non garantisce di evitare il colpo successivo. Restano da provare altre sequenze, prese alternate ai colpi e difese umane.

## Confronto storico dopo la revisione della CPU

Il 29 dicembre 2026 abbiamo ripetuto i 1.000 incontri della [prima rilevazione](BILANCIAMENTO_INIZIALE.md) con Godot 4.7.2, gli stessi semi e gli stessi lati. Tutti gli incontri sono terminati. Le modifiche riguardano solo le decisioni della CPU. Danni, costi e collisioni restano invariati.

| Indicatore | Prima | Dopo |
|---|---:|---:|
| Round | 2.491 | 2.528 |
| Vittorie KKK al livello 1 | 45% | 45% |
| Livello 2 | 42% | 42% |
| Livello 3 | 43% | 40% |
| Livello 4 | 57,5% | 48,5% |
| Livello 5 | 66% | 53,5% |
| Vittorie KKK complessive | 50,7% | 45,8% |
| Purification, colpi su avvii | 2.136/2.244 (95,2%) | 2.038/2.240 (91,0%) |
| Ground Breaker, colpi su avvii | 35/348 (10,1%) | 174/643 (27,1%) |
| Shatter, avvii | 0 | 364 |
| Vittorie P1 | 495 | 500 |

**I livelli 4 e 5 sono più equilibrati.** Slave vince il 54,2% del totale e il 60% al livello 3. Una prova intermedia con aperture più prudenti aveva portato Slave al 59,2% complessivo. La versione finale limita queste aperture ai livelli 4 e 5. Le modifiche sono state valutate insieme sugli stessi semi. Servono altri semi e prove umane per valutare quanto i risultati siano generalizzabili.

## Scelte della CPU e verifiche aperte

- **Proiettili.** La CPU può interrompere una camminata e considera il tempo già trascorso dall’avvio visibile di Purification. Slave a volte aspetta prima di usare la catena. Purification resta molto efficace, soprattutto al livello 2.
- **Ground Breaker.** Slave cerca un bersaglio a terra entro 425 unità in guardia alta prolungata o in recupero dopo il proiettile. Resta da distinguere il numero di parate dai tentativi a vuoto.
- **Shatter.** Dal livello 3 la CPU può reagire a colpi pesanti in piedi, a un altro Shatter o a guardie prolungate. Richiede una riserva di 300 unità e attende 180 tick prima di riprovare. Sono soglie tattiche della CPU. Il campione conta 170 impatti con danno senza parata su 364 avvii. Il sovraccarico resta da testare separatamente.
- **Difesa e combo.** La parata alta di Slave non è comparsa nei 20 incontri del test breve. Entrambi i personaggi hanno parato un pugno pesante nella prova mirata. Verificare contro giocatori umani la pressione in angolo e le combo di Slave da 70 danni. Gli incontri con vita limitata non escludono combo infinite.

Le tabelle seguenti riportano il campione attuale dopo tutte le correzioni.

<!-- dati -->

## Risultati per livello

| CPU | Round | KKK | Slave | Vittorie P1 | Coppie con esito diverso | Secondi reali¹ | Secondi timer |
|---|---|---|---|---|---|---|---|
| 1 | 496 | 45,00% | 55,00% | 100 | 0 | 22,11 | 19,96 |
| 2 | 496 | 35,00% | 65,00% | 100 | 0 | 19,89 | 17,48 |
| 3 | 507 | 40,50% | 59,50% | 97 | 33 | 18,35 | 15,13 |
| 4 | 520 | 47,00% | 53,00% | 104 | 20 | 15,92 | 13,14 |
| 5 | 504 | 51,00% | 49,00% | 100 | 28 | 16,94 | 13,95 |
| Totale | 2523 | 43,70% | 56,30% | 501 | 81 | 18,61 | 15,89 |

¹ Tempo simulato a 60 Hz dal primo comando alla fine del round, incluse le pause dei colpi e delle Super. Il timer di gioco esclude le pause. Entrambe le durate sono medie per round. Round finiti per tempo scaduto 0.

## Combo e danni

| CPU | Personaggio | Combo | Danno medio | Danno massimo | Max colpi | HP tolti per incontro |
|---|---|---|---|---|---|---|
| 1 | KKK | 16 | 14,25 | 17 | 2 | 226,66 |
| 1 | Slave | 6 | 13,67 | 17 | 2 | 229,52 |
| 2 | KKK | 618 | 15,84 | 22 | 3 | 206,07 |
| 2 | Slave | 1006 | 16,29 | 19 | 3 | 224,22 |
| 3 | KKK | 782 | 28,78 | 40 | 8 | 181,41 |
| 3 | Slave | 1132 | 24,32 | 35 | 6 | 195,55 |
| 4 | KKK | 1010 | 27,95 | 49 | 8 | 179,81 |
| 4 | Slave | 1128 | 26,60 | 59 | 10 | 180,23 |
| 5 | KKK | 1046 | 29,46 | 59 | 9 | 186,00 |
| 5 | Slave | 999 | 29,27 | 70 | 12 | 169,37 |
| Totale | KKK | 3472 | 26,38 | 59 | 9 | 195,99 |
| Totale | Slave | 4271 | 24,17 | 70 | 12 | 199,78 |

Le combo partono da due colpi. Il danno del contatore può superare la vita residua al KO. Gli HP tolti misurano invece la perdita effettiva di vita. La combo più lunga di ogni incontro è verificata contro il contatore del motore.

## Speciali e Super

| Personaggio | Mossa | Avvii | Colpi a segno | Danno per avvio |
|---|---|---|---|---|
| KKK | Purification | 2169 | 1874 | 9,01 |
| KKK | Hellfire | 702 | 513 | 7,34 |
| KKK | SpectralMarch | 341 | 0 | 0,00 |
| KKK | PhantomKick | 341 | 271 | 8,74 |
| KKK | Inferno | 1310 | 5387 | 21,62 |
| KKK | JudgmentDay | 516 | 1851 | 27,75 |
| KKK | BurningCross | 32 | 112 | 41,75 |
| Slave | ChainHook | 4820 | 3144 | 4,41 |
| Slave | ChainUppercut | 1670 | 1670 | 9,44 |
| Slave | IronCyclone | 824 | 613 | 7,49 |
| Slave | GroundBreaker | 632 | 172 | 2,99 |
| Slave | IronBarrage | 1313 | 4188 | 18,94 |
| Slave | Tempest | 524 | 2329 | 29,17 |
| Slave | Unchained | 111 | 450 | 22,44 |

Gli avvii sono ingressi nello stato della mossa. I colpi includono solo impatti con danno senza parata. Una Super può colpire più volte. Spectral March è uno spostamento, il calcio successivo viene contato come Phantom Kick. Chain Uppercut è contato separatamente da Chain Hook.

## Risorse e difesa

| Personaggio | Shatter | Surge | Deflect avviati | Impatti deviati | Di cui perfetti | Sovraccarichi |
|---|---|---|---|---|---|---|
| KKK | 242 | 1192 | 1511 | 136 | 48 | 0 |
| Slave | 153 | 895 | 1295 | 187 | 48 | 0 |

## Pressione in angolo

| Personaggio | Incontri in angolo | Secondi in angolo | Secondi sotto pressione | Max continuo in secondi |
|---|---|---|---|---|
| KKK | 60 | 89,73 | 6,53 | 1,27 |
| Slave | 35 | 93,32 | 11,15 | 1,40 |

Tempo totale entro 100 unità dal limite fisico dello stage. La pressione conta solo i fotogrammi in guardia o nelle quattro reazioni a un colpo a terra, pause incluse. Non misura la libertà di uscita, le cadute o la distanza dal bordo della telecamera.

<!-- dati -->

## Metodo e riproduzione

Ogni livello usa 100 coppie di partite a due round vinti. A ogni ritorno si invertono i lati mantenendo il seme di ciascun combattente. Il seme è 100000 × livello + 2 × indice della coppia (da 0 a 99), più 1 per Slave. Le due partite di una coppia sono correlate. La distanza iniziale è 512 unità e l’estensione dello stage 840, come in Versus.

Dalla radice del progetto, con Godot e Node disponibili nel PATH, eseguire in PowerShell

```powershell
foreach ($level in 1..5) {
    godot --headless --path game --script res://simulate_balance.gd -- $level
}
node tools/balance.cjs
```

[Il simulatore](game/simulate_balance.gd) scrive un record per incontro in `game/.godot/balance_1.jsonl` fino a `balance_5.jsonl`. [Il riepilogo](tools/balance.cjs) verifica gli esiti e aggiorna solo le tabelle e le relative note. Il confronto iniziale resta una fotografia delle due versioni misurate.
