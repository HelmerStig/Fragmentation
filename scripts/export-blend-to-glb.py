"""
Blender headless exporter for Fragmentation (Godot 4.7.2).
Usage:
    blender --background assets_src/characters/hero.blend --python scripts/export-blend-to-glb.py -- game/assets/characters/hero.glb
"""
import os
import sys
import bpy


def parse_output_path() -> str:
    if "--" not in sys.argv:
        raise SystemExit("ERROR: Pass output .glb path after '--'")
    args = sys.argv[sys.argv.index("--") + 1:]
    if not args:
        raise SystemExit("ERROR: Missing output .glb path after '--'")
    return os.path.abspath(args[0])


def main() -> None:
    out_path = parse_output_path()
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    # Export clean glTF 2.0 binary (.glb) ready for Godot 4
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=False,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_tangents=True,
        export_materials="EXPORT",
        export_skins=True,
        export_all_influences=False,
        export_animations=True,
        export_nla_strips=True,
        export_def_bones=True,
        export_optimize_animation_size=True,
    )
    print(f"EXPORTED GLB: {out_path}")


if __name__ == "__main__":
    main()
