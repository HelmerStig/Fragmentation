# Fracture · Overload

La [demo comparativa](http://127.0.0.1:5511/demo-moves/#Overload) mostra lo stato su KKK e Slave. Il personaggio mantiene Deflect fino a esaurire l'energia. La ricarica inizia al frame 31 e finisce al 631 a 60 Hz.

## Regole comuni al roster

- A zero energia, l'ultima mossa pagata si conclude. Un Deflect riuscito nello stesso istante può evitare l'esaurimento recuperando energia.
- Shatter, Surge e Deflect restano bloccati per 600 tick di simulazione. Le pause di impatto e di carica sospendono il conteggio. Le prese lasciano scorrere la ricarica.
- La guardia richiede 4 frame di recupero in più. Ogni impatto parato di Special o Super infligge il 20% del danno base della sua classe di potenza, arrotondato, minimo 1 punto. Questo danno può causare K.O. I colpi normali parati non tolgono vita.
- La barra arancione lampeggia, i colori del combattente si attenuano e le particelle si disperdono. Al completamento la barra torna turchese. Il round successivo riparte con la riserva piena.

## Nuovi personaggi

1. Integrare il combattente nella simulazione e nel catalogo. Servono Idle e Block con i rispettivi fogli Trimmed e le anteprime ridotte. Overload riusa queste pose.
2. Registrare il personaggio in `game/bake_pairs.gd` e `demo-moves/combat-clips.js`. Il simulatore attuale usa due slot. Per espanderlo parametrizzare la coppia e le prese del personaggio.
3. Dalla radice eseguire `godot --headless --path game -s bake_pairs.gd` per rigenerare `paired-data.js` dai dati della simulazione. Non modificare a mano i tempi esportati.
4. Eseguire `godot --headless --path game -s test_overload.gd`. Controllare anche la pagina del singolo personaggio, la leggibilità delle particelle e i due suoni di esaurimento e ripristino.
