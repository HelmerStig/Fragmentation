from pathlib import Path
from sys import argv
from PIL import Image

for source in argv[1:]:
    path = Path(source)
    dest = Path('game/generated') / path
    if dest.exists() and dest.stat().st_mtime >= path.stat().st_mtime:
        continue
    dest.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(path) as atlas:
        # Keep the 768 px source coordinates in the manifest, bake 512 px cells.
        width = 1152 if path.as_posix() in ('Slave/Trimmed/StandingHeavyPunch.png', 'Slave/Trimmed/CrouchingHeavyPunch.png') else 768
        assert not atlas.width % width and not atlas.height % 768
        atlas.resize((atlas.width*2//3, atlas.height*2//3), Image.Resampling.LANCZOS).save(dest, compress_level=2)
