"""Assemble task-matter-deploy/device.html (the round desk-device prototype at /device).

The shape kit (SK) is copied out of planner.html at build time, so the device draws blobs with exactly the
planner's renderer. The device speaks English and Korean: the Korean check-in sentence bank (POOL_KO) is copied from planner.html,
the English one (POOL) lives in device.src.html, and the build checks that both keep the same order, answer kinds and reversals.
Run after changing device.src.html or the planner:  python3 build/device/build.py
"""
import pathlib, re, sys
root = pathlib.Path(__file__).resolve().parents[2]
src = (root / 'build/device/device.src.html').read_text(encoding='utf-8')
planner = (root / 'task-matter-deploy/planner.html').read_text(encoding='utf-8')

def cut(text, start, end):
    i = text.index(start)
    j = text.index(end, i)
    return text[i:j].rstrip()

sk = cut(planner, 'const SK=(()=>{', '/* ===== end shape kit ===== */')

def swap(text, old, new, count=1):
    if text.count(old) != count:
        sys.exit(f'shape kit changed in planner.html: expected {count} x {old[:50]!r}')
    return text.replace(old, new)

# Device-only changes to the copied kit (planner.html itself is not touched):
# the four newer insides map straight to the lab renderer's kinds,
sk = swap(sk, "const LAB_CORE={ember:'glow',grains:'beads',thread:'knot'};",
          "const LAB_CORE={ember:'glow',grains:'beads',thread:'knot',smoke:'smoke',marble:'marble',frost:'frost',crystal:'crystal'};")
# a clear shell leaves little solid area, so the token is framed by its outline (faint rim counts, area never below the box),
sk = swap(sk, "if(a>.5){area++", "if(a>.1){area++", 2)
sk = swap(sk, "const {x0,y0,x1,y1,area}=box;", "let {x0,y0,x1,y1,area}=box;area=Math.max(area,.62*(x1-x0+1)*(y1-y0+1));")
# tokens drawn here are kept apart from the planner's saved ones (same browser storage, different look),
sk = swap(sk, "const STORE='tm-tok-v2|';", "const STORE='tm-tok-dev2|';")
# a device task marked o.inner keeps its shell as the axis made it: 무게, 끌림 and 뭉침 go to the inside instead (appearance.inner);
# every draw states inner, so a task without it never inherits the last one's,
sk = swap(sk, "  /* the kit camera looked from up-right (2.6, 2, 4.2);",
          "  appearance.inner=o.inner?{weight:axes.weight,pull:axes.pull,cohesion:q('o')}:null;if(o.inner){axes.weight=.3;axes.cohesion=.2}\n  /* the kit camera looked from up-right (2.6, 2, 4.2);")
sk = swap(sk, "L.setAxes(P.axes);L.setAppearance(P.appearance);", "L.setAxes(P.axes);L.setAppearance({inner:null,...P.appearance});")
# and the device asks the kit for the lab values of a task, to drive its own live renderer.
sk = swap(sk, "url:(o,kit,size)=>shapeURL(o,kit||'gloss',size),", "url:(o,kit,size)=>shapeURL(o,kit||'gloss',size),lab:(o,kit)=>o.lab?labDirect(o):labPatch(o,kit||'gloss'),")
# The English check-in sentence bank lives in device.src.html. It must keep the planner bank's shape:
# same six indices, same number of sentences, same answer kind (two end labels or N options) and same reversals.
def shape(text):
    body = cut(text, 'const POOL={', '}]};') + '}'
    rows, key = [], None
    for m in re.finditer(r"\b([a-f]):\[|\{q:'[^']*',(n5|opts):\[([^\]]*)\](,rev:1)?\}", body):
        if m.group(1):
            key = m.group(1)
        else:
            rows.append((key, 'n5' if m.group(2) == 'n5' else m.group(3).count("'") // 2, bool(m.group(4))))
    return rows
want, have = shape(planner), shape(src)
if len(want) != 42 or want != have:
    sys.exit(f'check-in bank in device.src.html no longer matches planner.html ({len(have)} vs {len(want)} sentences)')
pool_ko = cut(planner, 'const POOL={', 'const ANCHOR=').replace('const POOL={', 'const POOL_KO={', 1)
out = src.replace('/*@@SK@@*/', sk).replace('/*@@POOL_KO@@*/', pool_ko)
if '/*@@' in out:
    sys.exit('placeholder left in device.src.html')
(root / 'task-matter-deploy/device.html').write_text(out, encoding='utf-8')
print('device.html', len(out), 'bytes')
