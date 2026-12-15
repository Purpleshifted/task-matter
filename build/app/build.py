"""Builds the app pages: task-matter-deploy/tasks.html (형태 만들기) and task-matter-deploy/planner.html (planner).
   Sources moved into the repo 2026-12-08 (before, they lived in the project files under adhd-demo/).
   planner.src.html carries the shape kit inline between the shape-kit markers; this refreshes it from shapekit.js.
   Run:  python3 build/app/build.py   then, since /device copies the kit out of planner.html:  python3 build/device/build.py"""
import pathlib
D = pathlib.Path(__file__).resolve().parent; OUT = D.parents[1] / 'task-matter-deploy'
sk = (D / 'shapekit.js').read_text(encoding='utf-8')
css = (D / 'phone.css').read_text(encoding='utf-8')
look = (D / 'look-ui.css').read_text(encoding='utf-8')  # the pages' own UI per look, shared by both
src = (D / 'tasks.src.html').read_text(encoding='utf-8')
out = src.replace('/*@@CSS@@*/', css).replace('/*@@SHAPEKIT@@*/', sk).replace('/*@@LOOKUI@@*/\n', look)
assert '@@' not in out
(OUT / 'tasks.html').write_text(out, encoding='utf-8')
idx = (D / 'planner.src.html').read_text(encoding='utf-8')
a, b = '/* ===== shape kit', '/* ===== end shape kit ===== */\n'
i = idx.index(a); j = idx.index(b) + len(b); idx = idx[:i] + sk + idx[j:]
a, b = '/* ===== look ui', '/* ===== end look ui ===== */\n'
i = idx.index(a); j = idx.index(b) + len(b); idx = idx[:i] + look.rstrip('\n') + '\n' + idx[j:]
(D / 'planner.src.html').write_text(idx, encoding='utf-8')
(OUT / 'planner.html').write_text(idx, encoding='utf-8')
print('tasks.html', len(out), 'planner.html', len(idx))
