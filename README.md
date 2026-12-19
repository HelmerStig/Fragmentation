# Fragmentation — 2.5D / 3D Arcade Fighter (Godot 4)

Picchiaduro **2.5D** (gameplay su piano 2D X/Y a 60 FPS + grafica, luci, ombre e telecamera 3D) in **Godot 4.7.2 (Forward+)** con pipeline nativa **Blender → glTF 2.0 (`.glb`)**.

---

## Stato iniziale del progetto (Milestone 0 — Completata)

Il repository è stato inizializzato da zero con i moduli agnostici portati da `wedoo-fighters-godot` (ripuliti da qualsiasi dipendenza 2D o riferimento ai roster precedenti) e un prototipo 2.5D già giocabile e verificato in Godot 4.7.2 con **0 errori e 0 warning**.

### Cosa è già pronto

1. **Configurazione Godot 4.7.2 & Git LFS**
   - `game/project.godot`: Forward+, 60 FPS fisici fissi, MSAA 3D, viewport `1920×1200`, autoload `GameConfig` e `AudioManager`, mappa controlli completa **P1/P2 tastiera + doppio joypad**.
   - `.gitattributes`: Git LFS attivo per `*.glb`, `*.fbx`, `*.blend`, `*.psd`, texture (`*.png`, `*.webp`, `*.tga`, `*.exr`, `*.hdr`) e audio (`*.ogg`, `*.wav`, `*.mp3`).
   - `.gitignore`: esclude `game/.godot/`, `exports/`, `builds/`, backup Blender (`*.blend1`, `*.blend2`).

2. **Moduli core agnostici (portati dal 2D)**
   - `game/scripts/core/game_config.gd`: configurazione globale (`vs_cpu`, `cpu_difficulty`, `debug_mode`, toggle fullscreen `F11` / `Alt+Enter`, `user://settings.cfg`).
   - `game/scripts/core/audio_manager.gd` + `game/default_bus_layout.tres`: gestione bus `BGM`, `SFX`, `Ambient`, `UI` con crossfade BGM e pool SFX.
   - `game/scripts/fighter/input_buffer.gd`: buffer direzionale numpad `1..9`, motion arcade (`236`, `214`, `623`, doppi quarti) e comandi Super semplificati (`QCF/QCB + LP+MP` e tasti rapidi).
   - `game/scripts/fighter/combat_timing.gd`: finestre di **Counter Hit** e **Perfect Guard** a 60 FPS.
   - `game/data/framedata.json`: frame data dei 18 colpi normali (in piedi, accovacciato, in salto) con portate e pushback calibrati in metri 3D.

3. **Pipeline Blender → Godot**
   - Sorgenti Blender (fuori da `res://`): `assets_src/characters/`, `assets_src/animations/`, `assets_src/stages/`.
   - Asset pronti per Godot: `game/assets/characters/`, `game/assets/animations/`, `game/assets/stages/`, `game/assets/audio/{bgm,sfx}/`.
   - `scripts/export-blend-to-glb.py`: script Python headless per esportare `.blend → .glb` (glTF 2.0, Y-up, modificatori applicati, skinning, NLA strips, materiali e texture).
   - `scripts/export-assets.ps1`: batch exporter PowerShell incrementale (`assets_src/ → game/assets/`).

4. **Prototipo giocabile 2.5D (Milestone 0)**
   - `game/scenes/match/match_3d.tscn` + `game/scripts/match/match_3d.gd`: arena 3D di test (pavimento riflettente, linee neon, pilastri di profondità, luci direzionali + rim + bloom) con loop a 60 FPS e separazione pushbox.
   - `game/scripts/fighter/fighter_3d.gd`: state machine 2.5D completa (`IDLE`, `WALK`, `CROUCH`, `JUMP`, `ATTACK`, `BLOCK_STAND/CROUCH`, `HITSTUN`, `KNOCKDOWN`, `KO`), supporta il caricamento diretto di un `.glb` tramite `model_glb_path` (agganciando automaticamente `AnimationPlayer`), con fallback su **2 manichini 3D articolati** per testare subito il combattimento.
   - `game/scripts/match/camera_25d.gd`: telecamera dinamica con tracking del punto medio, zoom automatico in base alla distanza e camera shake sugli impatti.
   - `game/scripts/ui/fight_hud_3d.gd`: barre vita con damage trail, barre Super, timer 99s, banner `FIGHT! / COUNTER! / K.O.!` e legenda comandi.

---

## Struttura del repository

```text
Fragmentation/
├── assets_src/                 # File sorgenti Blender (.blend) — fuori da res://
│   ├── characters/             # Un file <id>.blend per personaggio (rig umanoide)
│   ├── animations/             # Libreria animazioni condivise (.blend -> .glb)
│   └── stages/                 # Diorami 3D degli stage (.blend)
├── REFERENCE PERSONAGGI/       # Tavole e reference visive dei personaggi
├── exports/                    # Build standalone generate (ignorato da Git)
├── scripts/
│   ├── export-blend-to-glb.py  # Script Python Blender headless (.blend -> .glb)
│   └── export-assets.ps1       # Batch exporter PowerShell (assets_src/ -> game/assets/)
└── game/                       # Progetto Godot 4.7.2 (apri game/project.godot)
    ├── assets/
    │   ├── characters/         # Modelli .glb importati in Godot
    │   ├── animations/         # Librerie animazioni .glb condivise
    │   ├── stages/             # Stage .glb importati in Godot
    │   └── audio/              # bgm/ e sfx/ (.ogg / .wav)
    ├── data/
    │   └── framedata.json      # Frame data e parametri 3D dei colpi base
    ├── default_bus_layout.tres # Bus audio BGM / SFX / Ambient / UI
    ├── scenes/
    │   └── match/match_3d.tscn # Prototipo giocabile Milestone 0
    └── scripts/
        ├── core/               # GameConfig, AudioManager
        ├── fighter/            # InputBuffer, CombatTiming, Fighter3D
        ├── match/              # Match3D, Camera25D
        └── ui/                 # FightHud3D
```

---

## Convenzioni Blender → Godot

1. **Scala**: `1 unità Blender = 1 metro Godot` (personaggio alto ~`1.75 m`–`1.85 m`, piedi appoggiati a `Z = 0` in Blender / `Y = 0` in Godot).
2. **Orientamento**: personaggio rivolto verso il fronte standard in Blender; `Fighter3D` ruota automaticamente `VisualRoot` verso `+X` (destra) o `-X` (sinistra).
3. **Scheletro condiviso**: usa lo stesso rig umanoide (Mixamo / AccuRIG / Rigify) per tutti i personaggi così le animazioni base in `assets_src/animations/` si riusano su tutto il roster.
4. **Esportazione automatica**:
   ```powershell
   # Esporta tutti i .blend modificati in game/assets/*.glb
   .\scripts\export-assets.ps1

   # Esporta solo una categoria
   .\scripts\export-assets.ps1 -Category characters
   .\scripts\export-assets.ps1 -Category stages

   # Forza riesportazione completa
   .\scripts\export-assets.ps1 -Force
   ```

---

## Comandi (Prototipo Milestone 0)

- **P1**: `W A S D` movimento/salto/crouch · `U I O` pugni (LP/MP/HP) · `J K L` calci (LK/MK/HK) · `H` Special · `Spazio` Super
- **P2**: Frecce movimento · Numpad `4 5 6` pugni · Numpad `1 2 3` calci · Numpad `0` Special
- **Utilità**: `R` reset round · `F11` / `Alt+Enter` schermo intero

---

## Prossimi passi consigliati (Milestone 1)

1. **Primo personaggio `.glb` su `Fighter3D`**: esportare il primo modello umanoide da Blender/Mixamo in `game/assets/characters/<id>.glb`, collegare `AnimationTree` (blending fluido tra `idle`, `walk`, `attack`, `hitstun`) e agganciare hitbox/hurtbox alle ossa tramite `BoneAttachment3D`.
2. **Libreria animazioni condivisa**: importare il set base (~25–30 clip) in `game/assets/animations/` riutilizzabile da tutto il roster.
3. **Sistema Combo, Special, Super & Telecamera Cinematica**: collegare `InputBuffer` a Special/Super 3D con `GPUParticles3D` e zoom/orbita di `Camera25D` durante il Super Freeze.
4. **Primo stage 3D reale + CPU AI**: sostituire l'arena prototipo con il primo diorama `.glb` da `assets_src/stages/` e adattare la CPU AI in metri.
