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
# (the insides, the inner values and the kit's lab export now come from matter-core: window.TMBlob, see build/parts/task-blob.js)
# a clear shell leaves little solid area, so the token is framed by its outline (faint rim counts, area never below the box),
sk = swap(sk, "if(a>.5){area++", "if(a>.1){area++", 1)
sk = swap(sk, "const {x0,y0,x1,y1,area}=box;", "let {x0,y0,x1,y1,area}=box;area=Math.max(area,.62*(x1-x0+1)*(y1-y0+1));")
# tokens drawn here are kept apart from the planner's saved ones (same browser storage, different look),
sk = swap(sk, "const STORE='tm-tok-v2|';", "const STORE='tm-tok-dev3|';")
# and the device never cuts a blob out of its background. Its tokens are drawn straight onto the plain backdrop they are blended over
# (window.TM_TOKEN, set by the device's look table; plainShot() lives in device.src.html). TM_TOKEN joins the token's cache key.
sk = swap(sk, "L.setAxes(P.axes);L.setAppearance(P.appearance);L.setRotation(P.yaw,P.pitch,P.roll);\n    const g=document.createElement('canvas')",
          "const TT=window.TM_TOKEN;L.setAxes(P.axes);L.setAppearance(TT?{...P.appearance,...TT.ap}:P.appearance);L.setRotation(P.yaw,P.pitch,P.roll);\n    const g=document.createElement('canvas')")
sk = swap(sk, "let out=gx.createImageData(N,N),box=L.lookName()==='lab'?labLinear(L,N,gx,out):null;", "let out=gx.createImageData(N,N),box=TT?plainShot(L,N,gx,out,TT):L.lookName()==='lab'?labLinear(L,N,gx,out):null;")
sk = swap(sk, "const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');\n    const s=Math.min(Math.sqrt(N*N*.34/area)", "const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');if(box.fill){x.fillStyle=box.fill;x.fillRect(0,0,N,N)}\n    const s=Math.min(Math.sqrt(N*N*.34/area)")
sk = swap(sk, "o.inner?1:'',window.TMLook?TMLook.sig():'lab'].join('|')}", "o.inner?1:'',window.TM_TOKEN?JSON.stringify(window.TM_TOKEN):'',window.TMLook?TMLook.sig():'lab'].join('|')}")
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
