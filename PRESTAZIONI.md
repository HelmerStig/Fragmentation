# VICEBOUND · Prestazioni su Windows

29 dicembre 2026 · Godot 4.7.2 · NVIDIA GeForce RTX 2060 · driver 610.88 · OpenGL Compatibility. L’obiettivo di 60 FPS lascia 16,67 ms per fotogramma.

## Confronto a 1920 × 1200

| Misura | Prima | Dopo |
|---|---:|---:|
| Memoria texture massima campionata | 7.711 MiB | 2.550 MiB |
| Primo caricamento di Mississippi Night | 3,61 s | 1,01 s |
| Passaggio al Campo di cotone | 291 ms | 278 ms |
| Fotogrammi oltre 16,67 ms su 3.748 | 18 | 1 |
| Tempo massimo durante un KO | 44,15 ms | 16,73 ms |
| Tempo massimo durante una rivincita | 26,36 ms | 8,18 ms |
| Mississippi Night con CRT, 95° percentile | 13,86 ms | 11,81 ms |
| Campo di cotone con CRT, 95° percentile | 12,88 ms | 9,17 ms |

Il [test](game/test_performance.gd) esegue un passo logico per fotogramma, senza VSync. Include 360 passi di combattimento per impostazione CRT, entrambe le Super di livello 3, KO cinematografici, schermate di vittoria e rivincite. Il combattimento simulato può quindi procedere più rapidamente del gioco normale. La prima versione registrava anche errori di disegno di Unchained, quindi il confronto comprende sia le ottimizzazioni sia la correzione della cinematica.

Le singole misure di caricamento vanno dall’avvio del loader al primo fotogramma dopo la transizione. Il secondo stage riutilizza le risorse comuni. Cache del sistema e compilazione degli shader possono influire sui risultati. La memoria texture è il contatore di Godot a fine fase, non una lettura diretta della memoria residente sulla scheda video.

Dati grezzi [prima](benchmarks/prima.csv) e [dopo](benchmarks/dopo.csv).

## Combattimento a velocità reale

Per ogni riga la CPU esegue 1.200 passi a 60 Hz, circa 20 secondi. Il rendering è libero, con VSync disattivato. I tempi misurano gli intervalli fra fotogrammi renderizzati. Il 95° percentile indica il tempo entro cui si completa il 95% dei fotogrammi.

| Risoluzione | Arena | CRT | Media ms | 95° percentile ms | Massimo ms | Oltre 16,67 ms |
|---|---|---|---:|---:|---:|---:|
| 1920 × 1200 | Mississippi Night | Sì | 4,20 | 6,06 | 86,67 | 1 / 4.755 |
| 1920 × 1200 | Mississippi Night | No | 4,08 | 5,72 | 15,51 | 0 / 4.902 |
| 1920 × 1200 | Campo di cotone | Sì | 3,42 | 4,91 | 13,26 | 0 / 5.850 |
| 1920 × 1200 | Campo di cotone | No | 3,18 | 4,11 | 14,84 | 0 / 6.298 |
| 1920 × 1080 | Mississippi Night | Sì | 4,13 | 5,98 | 14,53 | 0 / 4.837 |
| 1920 × 1080 | Mississippi Night | No | 4,03 | 5,61 | 21,78 | 2 / 4.958 |
| 1920 × 1080 | Campo di cotone | Sì | 3,40 | 4,88 | 17,72 | 1 / 5.880 |
| 1920 × 1080 | Campo di cotone | No | 3,22 | 4,50 | 14,90 | 0 / 6.210 |

Nei primi due passaggi 4 fotogrammi su 43.690 superano il budget. A 1080p il primo picco coincide con l’avvio della sequenza senza CRT. Gli altri due si verificano durante Purification contro Deflect. La coincidenza non dimostra la causa. Il picco a 1200p precede l’aggiunta del registro dettagliato dei fotogrammi lenti.

Nella [ripetizione a 1920 × 1200](benchmarks/realtime_16_10_repeat.csv) tutti i 22.109 fotogrammi rientrano nel budget. Mississippi Night con CRT raggiunge un massimo di 14,46 ms. Il picco di 86,67 ms resta senza causa confermata. In totale 4 fotogrammi su 65.799 superano 16,67 ms.

Dati dei primi due passaggi [16:10](benchmarks/realtime_16_10.csv) e [16:9](benchmarks/realtime_16_9.csv).

## Modifiche

- 103 atlanti dei combattenti e 7 pagine delle cinematiche usano la compressione GPU ad alta qualità BC7. I PNG sorgente e le coordinate dei fotogrammi sono invariati. La compressione può introdurre piccole differenze visive. Per la distribuzione verificare il supporto BPTC anche sul PC di destinazione e mantenere i file `.png.import` durante la rigenerazione.
- Il gioco prepara i contorni dei titoli più frequenti durante il caricamento. I caratteri grandi del match usano il campionamento a dimensione naturale. Menu e selezione mantengono le impostazioni precedenti.
- Il lancio finale di Unchained usa un indice intero per la posa aerea anche quando il tempo della cinematica è frazionario. Le due arene hanno completato il test grafico senza errori di script.

## Riproduzione

Eseguire dalla radice con Godot disponibile nel PATH, un comando per volta. Le prove usano il rendering grafico e silenziano la scena per la sola sessione di test. Non modificano le impostazioni di gioco salvate.

```powershell
godot --path game --disable-vsync --script res://test_performance.gd
godot --path game --disable-vsync --script res://test_performance.gd -- --live
godot --path game --disable-vsync --script res://test_performance.gd -- --live --wide
```

Il test usa la risoluzione della finestra di gioco. L’opzione `--wide` richiede una finestra di 1920 × 1080. I CSV in `game/.godot/performance*.csv` riportano le dimensioni effettive. Verificare che il log termini con `OK performance` e sia privo di errori di script.
