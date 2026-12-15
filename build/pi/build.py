"""Assemble task-matter-deploy/matter-core-pi.js: the lab renderer for the Raspberry Pi's round player.

The Pi's GPU (VC4, VideoCore IV) only offers WebGL 1, and the shared renderer (matter-core.js, three.js r187) needs WebGL 2.
This file is the same renderer bound to three.js r160 (the last line that still runs on WebGL 1), with 박진's work on the
`jinpark` branch, brought up to jinpark 62ef221 (2026-12-15, "task37"): WebGL 1 context and transmission sampling without
GLSL ES 3 (webgl1.js), VC4 refraction in view space, physical materials without screen derivatives, the device smoke atlas
(24^3 field packed in 2D slices), batched smoke specks, single-colour targets with depth/stencil, the r160 refraction buffer
patched below (8-bit, linear, no mipmaps, 384 px, no double draw of enclosed insides), and on a VC4 (or with ?compat=1)
a "direct" path that draws the shape with one light shader. The rules for changing any of it are in build/pi/JINPARK.md.

Only the player uses it: /device and /play load it on a Raspberry Pi (Linux ARM), where WebGL 2 is missing, or with ?pi=1 / ?gl1=1.
The lab, the phone app and the planner keep matter-core.js (WebGL 2) as it is.

It is made from the generated matter-core.js, so every renderer change on main (shape rule, materials) reaches the Pi too.
swaps.json holds the Pi-only edits (jinpark's renderer.js and look.js against main's); each must match exactly once, so a
renderer change that touches one of them stops the build here instead of breaking the Pi silently. When that happens, port the
change into the swap by hand and keep it GLSL ES 1.00 (see JINPARK.md), then run build/tests/webgl1.html.
Run after build/parts/build.py:  python3 build/pi/build.py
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

# main's own fixes on top of jinpark's swaps (each must match once).
# VC4 glass: the lab keeps the body's own lit colour where little shows through (a dark stage), so frost and other cloudy
# bodies stay light; the VC4 shortcut only kept 5 % of it and frost went dark green on the Pi. Same rule as TM_TRANSMISSION.
for old, new in [
    # VC4 has no room environment: an even room colour goes into the shader's indirect light instead (webgl1.js TMFakeEnv)
    ('.replace("#include <transmission_fragment>",vc4?TM_VC4_GLASS:TM_TRANSMISSION);',
     '.replace("#include <transmission_fragment>",vc4?TM_VC4_GLASS:TM_TRANSMISSION)'
     '.replace("#include <lights_fragment_maps>","#include <lights_fragment_maps>\\n"+(window.TMFakeEnv?window.TMFakeEnv():""));'),
    ('m.customProgramCacheKey=()=>(shell?"matter-v6-shell":"matter-v6")+(vc4?"-vc4-"+pattern+(intro?"-intro":""):"");',
     'm.customProgramCacheKey=()=>(shell?"matter-v6-shell":"matter-v6")+(vc4?"-vc4-"+pattern+(intro?"-intro":""):"")+(window.TMFakeEnv?window.TMFakeEnv(true):"");'),
    ('  glass+=totalDiffuse*(1.0-uClear)*.05+tint*uGel*rim;',
     '  float behind=dot(inside,vec3(.2126,.7152,.0722));\n'
     '  glass+=totalDiffuse*(.05*(1.0-uClear)+.9*max(0.0,1.0-uClear*1.25)*(1.0-smoothstep(.04,.45,behind)))+tint*uGel*rim;'),
]:
    if core.count(old) != 1:
        sys.exit(f'Pi fix matches {core.count(old)} times now: {old[:90]!r}')
    core = core.replace(old, new)

engine = read(HERE / 'three-r160.min.js')


def eswap(text, old, new):
    if text.count(old) != 1:
        sys.exit(f'three-r160 engine patch matches {text.count(old)} times: {old[:90]!r}')
    return text.replace(old, new)


# r160's internal transmission buffer is independent of our scene targets. The player samples it with explicit linear taps,
# so on the device (renderer.tmDevice) it is 8-bit, linear and without a half-float mip chain each frame. 1006 is LinearFilter
# in r160; the minified name D is shadowed by the canvas width in this scope.
if 'D=1006,N=1007,O=1008,F=1009' not in engine:
    sys.exit('three-r160 engine constants changed')
engine = eswap(engine, 'generateMipmaps:!0,type:ht.has("EXT_color_buffer_half_float")?V:F,minFilter:O,samples:s?4:0',
    'stencilBuffer:!!S.tmDevice,generateMipmaps:!S.tmDevice,type:S.tmDevice?F:ht.has("EXT_color_buffer_half_float")?V:F,minFilter:S.tmDevice?1006:O,samples:s?4:0')
# On VC4, enclosed opaque objects have already been drawn into the refraction buffer. Everything is inside the glass.
engine = eswap(engine, 'r.length>0&&Kt(r,e,n),s.length>0&&Kt(s,e,n)',
    'r.length>0&&(!S.tmEnclosed||!s.length)&&Kt(r,e,n),s.length>0&&Kt(s,e,n)')
# The default WebGL 1 path rounds 384 down to 256. The VC4 target uses non-mipmapped linear sampling and clamp-to-edge,
# so it can match the canvas.
engine = eswap(engine, 'rt.setSize(he(at.x),he(at.y))',
    'S.tmEnclosed?rt.setSize(Math.min(384,at.x),Math.min(384,at.y)):rt.setSize(he(at.x),he(at.y))')

# Without half-float render targets TMRoomEnvironment asks the PMREM for 8-bit targets (pmrem.tmType = UnsignedByteType) instead
# of dropping the environment, which left every lab material darker on the Pi than in the lab.
engine = eswap(engine, 'generateMipmaps:!1,type:V,format:j,colorSpace:Ht,depthBuffer:!1}',
    'generateMipmaps:!1,type:this.tmType||V,format:j,colorSpace:Ht,depthBuffer:!1}')

out = (f"/*!\n{read(HERE / 'three-LICENSE')}\n*/\n" + engine
       + '\n(()=>{\n' + read(HERE / 'webgl1.js') + core)
(DEPLOY / 'matter-core-pi.js').write_text(out, encoding='utf-8', newline='\n')
print('matter-core-pi.js', len(out), 'bytes')
