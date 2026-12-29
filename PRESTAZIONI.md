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
