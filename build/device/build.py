"""Assemble task-matter-deploy/device.html (the round desk-device prototype at /device).

The shape kit (SK) and the check-in sentence bank (POOL) are copied out of planner.html at build time,
so the device draws blobs with exactly the planner's renderer and asks the same sentences.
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
pool = cut(planner, 'const POOL={', 'const ANCHOR=')
out = src.replace('/*@@SK@@*/', sk).replace('/*@@POOL@@*/', pool)
if '/*@@' in out:
    sys.exit('placeholder left in device.src.html')
(root / 'task-matter-deploy/device.html').write_text(out, encoding='utf-8')
print('device.html', len(out), 'bytes')
