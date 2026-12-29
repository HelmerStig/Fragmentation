# VICEBOUND · Bilanciamento KKK e Slave

Prima rilevazione del 29 dicembre 2026 con Godot 4.7.2. Tutti i 1.000 incontri sono terminati entro il limite di 36.000 fotogrammi. Non sono stati modificati danni, costi o comportamenti della CPU.

**Il risultato complessivo nasconde un cambio di vantaggio.** KKK vince 507 incontri e Slave 493. Slave prevale ai livelli 1–3, KKK ai livelli 4–5. Al livello 5 KKK vince 132 incontri su 200. P1 vince 495 volte. I risultati descrivono questi controller e non bastano per stabilire l’equilibrio tra giocatori umani.

## Prossime verifiche

1. **Difesa di Slave contro Purification.** Purification registra 2.136 colpi su 2.244 avvii. Ripetere il livello 5 variando solo la risposta ai proiettili e confrontare vittorie e danni sugli stessi semi. Il dato aggregato non dimostra la causa del vantaggio.
2. **Ground Breaker.** Solo 35 colpi su 348 avvii. Separare i tentativi parati da quelli fuori portata e verificare la scelta della distanza prima di aumentare i danni.
3. **Shatter.** In [cpu_controller.gd](game/cpu_controller.gd) la CPU lo tenta solo contro un avversario in sovraccarico. Nessuno è entrato in sovraccarico. Provare situazioni controllate con energia ridotta e pressione al muro. Questo campione non misura l’efficacia di Shatter.
4. **Combo e angolo.** Nessun blocco ha impedito la fine di un incontro. Il danno massimo di Slave raggiunge 70 su 100. Riprodurre le sequenze più lunghe in allenamento, su entrambi i lati, provando parata e Deflect al primo frame libero. Gli incontri con vita limitata non escludono combo infinite.

<!-- dati -->

## Risultati per livello

| CPU | Round | KKK | Slave | Vittorie P1 | Coppie con esito diverso | Secondi reali¹ | Secondi timer |
|---|---|---|---|---|---|---|---|
| 1 | 496 | 45,00% | 55,00% | 100 | 0 | 22,11 | 19,96 |
| 2 | 502 | 42,00% | 58,00% | 100 | 0 | 20,03 | 17,63 |
| 3 | 498 | 43,00% | 57,00% | 98 | 34 | 18,05 | 14,92 |
| 4 | 497 | 57,50% | 42,50% | 99 | 25 | 16,38 | 13,50 |
| 5 | 498 | 66,00% | 34,00% | 98 | 28 | 16,22 | 13,40 |
| Totale | 2491 | 50,70% | 49,30% | 495 | 87 | 18,56 | 15,88 |

¹ Tempo simulato a 60 Hz dal primo comando alla fine del round, incluse le pause dei colpi e delle Super. Il timer di gioco esclude le pause. Entrambe le durate sono medie per round. Round finiti per tempo scaduto 0.

## Combo e danni

| CPU | Personaggio | Combo | Danno medio | Danno massimo | Max colpi | HP tolti per incontro |
|---|---|---|---|---|---|---|
| 1 | KKK | 16 | 14,25 | 17 | 2 | 226,66 |
| 1 | Slave | 6 | 13,67 | 17 | 2 | 229,52 |
| 2 | KKK | 640 | 15,78 | 19 | 3 | 213,23 |
| 2 | Slave | 1020 | 16,30 | 19 | 3 | 225,01 |
| 3 | KKK | 728 | 28,76 | 40 | 8 | 176,16 |
| 3 | Slave | 1098 | 24,11 | 35 | 6 | 187,00 |
| 4 | KKK | 1028 | 28,31 | 49 | 8 | 190,16 |
| 4 | Slave | 1045 | 26,64 | 51 | 9 | 165,00 |
| 5 | KKK | 1064 | 29,56 | 59 | 8 | 190,59 |
| 5 | Slave | 920 | 28,18 | 70 | 12 | 147,09 |
| Totale | KKK | 3476 | 26,42 | 59 | 8 | 199,36 |
| Totale | Slave | 4089 | 23,71 | 70 | 12 | 190,72 |

Le combo partono da due colpi. Il danno del contatore può superare la vita residua al KO. Gli HP tolti misurano invece la perdita effettiva di vita. La combo più lunga di ogni incontro è verificata contro il contatore del motore.

## Speciali e Super

| Personaggio | Mossa | Avvii | Colpi a segno | Danno per avvio |
|---|---|---|---|---|
| KKK | Purification | 2244 | 2136 | 9,99 |
| KKK | Hellfire | 720 | 520 | 7,27 |
| KKK | SpectralMarch | 437 | 0 | 0,00 |
| KKK | PhantomKick | 437 | 338 | 8,51 |
| KKK | Inferno | 1330 | 5500 | 21,55 |
| KKK | JudgmentDay | 506 | 1842 | 27,89 |
| KKK | BurningCross | 26 | 88 | 40,62 |
| Slave | ChainHook | 5203 | 3213 | 4,19 |
| Slave | ChainUppercut | 1653 | 1653 | 9,47 |
| Slave | IronCyclone | 795 | 608 | 7,73 |
| Slave | GroundBreaker | 348 | 35 | 1,11 |
| Slave | IronBarrage | 1245 | 3896 | 18,60 |
| Slave | Tempest | 459 | 2014 | 29,23 |
| Slave | Unchained | 100 | 380 | 20,86 |

Gli avvii sono ingressi nello stato della mossa. I colpi includono solo impatti con danno senza parata. Una Super può colpire più volte. Spectral March è uno spostamento, il calcio successivo viene contato come Phantom Kick. Chain Uppercut è contato separatamente da Chain Hook.

## Risorse e difesa

| Personaggio | Shatter | Surge | Deflect avviati | Impatti deviati | Di cui perfetti | Sovraccarichi |
|---|---|---|---|---|---|---|
| KKK | 0 | 1257 | 1537 | 88 | 39 | 0 |
| Slave | 0 | 819 | 1103 | 113 | 33 | 0 |

## Pressione in angolo

| Personaggio | Incontri in angolo | Secondi in angolo | Secondi sotto pressione | Max continuo in secondi |
|---|---|---|---|---|
| KKK | 43 | 77,13 | 10,58 | 1,67 |
| Slave | 49 | 129,23 | 15,97 | 2,02 |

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

[Il simulatore](game/simulate_balance.gd) scrive un record per incontro in `game/.godot/balance_1.jsonl` fino a `balance_5.jsonl`. [Il riepilogo](tools/balance.cjs) verifica gli esiti e aggiorna solo le tabelle e le relative note. Le conclusioni iniziali si riferiscono alla prima rilevazione.
