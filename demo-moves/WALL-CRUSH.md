# Wall Crush

[Confronta le anteprime](http://127.0.0.1:5511/demo-moves/#WallCrush) oppure apri la scheda di [KKK](http://127.0.0.1:5511/demo-moves/#KKK/WallCrush) o [Slave](http://127.0.0.1:5511/demo-moves/#Slave/WallCrush).

Usa Shatter (LB, Q o L) quando l'avversario a terra dista al massimo 150 px dal limite dello stage nella direzione del colpo. Vale anche contro la guardia. Deflect evita lo schianto.

Il volo dura 6 tick. Dal contatto con la parete il bersaglio resta sospeso per 42 tick, oppure 60 se era in Overload al colpo. Il recupero di Shatter occupa parte di questo tempo. Per provare la combo, colpisci da vicino e usa un pugno leggero appena finisce il recupero. Senza seguito, il bersaglio cade e si rialza stordito.

## Nuovi personaggi

La demo mostra la sequenza standard contro la guardia bassa, senza colpo successivo. Riusa Shatter, AirHurt, Grounded, WakeUp e Dizzy. Controlla in particolare la sagoma a bordo schermo, la posizione dei piedi dopo la caduta e la portata del primo pugno.

Dal repository esegui `godot --headless --path game -s test_wall_crush.gd` e poi `godot --headless --path game -s bake_pairs.gd`. I tempi dello schianto e dell'atterraggio in `paired-data.js` provengono dal simulatore.
