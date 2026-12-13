"""Assemble task-matter-deploy/matter-core-pi.js: the lab renderer for the Raspberry Pi's round player.

The Pi's GPU (VC4, VideoCore IV) only offers WebGL 1, and the shared renderer (matter-core.js, three.js r187) needs WebGL 2.
This file is the same renderer bound to three.js r160 (the last line that still runs on WebGL 1), with the changes 박진 made on
the `jinpark` branch (2026-12-12): WebGL 1 context, 8-bit render targets, GLSL ES 1 shader fixes, and on a VC4 (or with ?compat=1)
a "direct" path that draws the shape with one light shader (no fur, no glass refraction, no look pass, mesh grid at most 36).

Only the player uses it: /play?pi=1 (the "Raspberry Pi ↗" button on /device), or /play on a browser without WebGL 2.
The lab, the phone app and the device page keep matter-core.js as it is.

It is made from the generated matter-core.js, so every renderer change on main reaches the Pi too. swaps.json holds the
Pi-only edits; each must match exactly once, so a renderer change that touches one of them stops the build here instead of
breaking the Pi silently. Run after build/parts/build.py:  python3 build/pi/build.py
"""
import json, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
DEPLOY = HERE.parents[1] / 'task-matter-deploy'
read = lambda p: p.read_text(encoding='utf-8')

core = read(DEPLOY / 'matter-core.js')
start = 'var Da=class extends kn'
if core.count(start) != 1 or not core.rstrip().endswith('window.MatterRenderer=rl;})();'):
    sys.exit('matter-core.js no longer has the expected shape (engine, then the renderer from "var Da=class extends kn")')
core = core[core.index(start):]  # drop the bundled r187 engine; webgl1.js binds the same names to r160

for n, s in enumerate(json.loads(read(HERE / 'swaps.json'))):
    k = core.count(s['old'])
    if k != 1:
        sys.exit(f"Pi swap {n} ({s['file']}) matches {k} times now: {s['old'][:90]!r}")
    core = core.replace(s['old'], s['new'])

out = (f"/*!\n{read(HERE / 'three-LICENSE')}\n*/\n" + read(HERE / 'three-r160.min.js')
       + '\n(()=>{\n' + read(HERE / 'webgl1.js') + core)
(DEPLOY / 'matter-core-pi.js').write_text(out, encoding='utf-8', newline='\n')
print('matter-core-pi.js', len(out), 'bytes')
