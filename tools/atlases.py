from argparse import ArgumentParser
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib
import json
import shutil
from PIL import Image


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def bake(source):
    path = Path(source)
    dest = args.output / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    # Retain shipped artwork only for a matching source/output pair.
    locked = baseline.get(source)
    previous = Path('game/generated') / source
    if locked and digest(path) == locked['source'] and previous.exists():
        if digest(previous) != locked['output']:
            raise ValueError(f'{previous}: local artwork differs from the baseline')
        shutil.copyfile(previous, dest)
        return
    with Image.open(path) as atlas:
        cell = (768, 768)
        if source == 'demo-stages/assets/unchained-angles.png':
            cell = (512, 512)
        elif source in ('Slave/Trimmed/StandingHeavyPunch.png', 'Slave/Trimmed/CrouchingHeavyPunch.png'):
            cell = (1152, 768)
        if atlas.width % cell[0] or atlas.height % cell[1]:
            raise ValueError(f'{source}: invalid sheet {atlas.size} for {cell}')
        # Godot scales the original regions by 2/3. Round up fractional edges.
        size = tuple((n * 2 + 2) // 3 for n in atlas.size)
        with atlas.resize(size, Image.Resampling.LANCZOS) as result:
            result.save(dest, compress_level=2)
    with Image.open(dest) as check:
        check.verify()


parser = ArgumentParser()
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('sources', nargs='+')
args = parser.parse_args()
baseline = json.loads(Path(__file__).with_name('atlas-baseline.json').read_text())
with ThreadPoolExecutor(max_workers=3) as pool:
    list(pool.map(bake, args.sources))
