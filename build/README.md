# Task Matter — build sources

`task-matter-deploy/index.html`, `matter-core.js`, and the app and player HTML are generated. Edit the sources here and regenerate the affected outputs from the repository root.

```
python3 build/parts/build.py build/base.html task-matter-deploy/index.html
python3 build/app/build.py
python3 build/device/build.py
```

For the round player, see the [WebGL 1, deployment, and Raspberry Pi guide](device/README.md). Run `python3 build/device/preview.py` to serve the standalone player at `http://127.0.0.1:8000/play`.

| File | What it holds |
|---|---|
| `base.html` | The original single-file app (three.js r187 bundle, mesher `ph`, SDF `ag`, UI). `build.py` patches it with string swaps that must match exactly once. |
| `parts/build.py` | The merge: swaps into `base.html`, inlines the parts below. Mesh pipeline hooks: `tmIconAxes` → grid sampling → `tmBlurGrid` (아이콘화) → marching tetrahedra → `tmRefine` (skipped when 아이콘화 > 0) → `tmTaubin` → `tmCutMesh` (면 깎기) → `tmCullSpecks`. |
| `parts/sdf.js` | Base shapes (`tmBase`/`tmAsset`, 24 prims), planar cuts, refine, speck culling, 아이콘화 helpers. |
| `matter-core.js` (generated) | Shared WebGL 1 renderer for the lab, tasks, planner, and device. The build links the mesher and materials to the vendored Three.js r160 engine. `parts/webgl1.js` creates WebGL 1 contexts for both the shared renderer and the shape kit. |
| `parts/look.js` | One site-wide **look** setting (`window.TMLook`, localStorage `tm-look-v1`): `lab` (the lab as it was, untouched), `sphere` (blob in a glass sphere), `gradient` (grainy colour blur), `chroma` (chromatography bands), each with its own controls; and the site-wide **language** (`window.TMLang`, `tm-lang` = ko/en). Every page that loads matter-core follows both; a change on one page reaches the others (storage event, document events `tm-look` / `tm-lang`). `?look=` and `?lang=` in a URL set them. |
| `parts/task-blob.js` | One translation from a task to the renderer (`window.TMBlob`): axis → shell shape, hue → colours, burden → kind of inside (frost, smoke, thread, grains, marble, crystal), minutes → size, five values → the inside. Used by the app's shape kit and so by the device. |
| `parts/renderer.js` | Materials and shader patch (`tmPatch`, `TM_TRANSMISSION`), see-through and roughness, blur pass, shape descriptor. |
| `parts/defaults.js` | Axis defaults `Fa`, geometry keys `TM_GEO`, material table. |
| `parts/app.js` | All UI and logic: flow, taste learning, partial suggestions, family naming + `/api/classify`, records (kept in the browser only: the lab is the demo and never writes to an account), chips, record touch-up panel. |
| `parts/body.html`, `parts/extra.css` | Markup and styles added on top of the base app. |
| `parts/task_layer.mjs` | Writes `task-matter-deploy/task-layer.js` (the lab's local task layer as an ES module for other pages) from `app.js`. Re-run after changing `PRIM_AFF`, `KIND_AFF`, `PRIM_TASKS`, `CONCEPTS` or the task-layer words. |
| `parts/library.js`, `parts/protos*.json` | Task library; shape prototypes for local family naming. |

## Tests (`tests/`)

Playwright scripts written during development; they expect Chrome at `/usr/bin/google-chrome` and absolute `/home/claude/...` / `/tmp/...` paths, so adjust paths before running. Open the page with `?qa` (no storage, no account).

- `kit_lab.py` — final save with task type, kit export, transparent chips.
- `demo_test2.py` — demo planner with `planner-kit.js`, signed-out (published kit) and signed-in (fake Clerk in `stub/`).
- `icon.py`, `recedit.py` — 아이콘화 renders and the record touch-up panel.
- `see2.py`, `rough.py`, `burst.py`, `speck.py` — see-through, roughness, urchin spikes, speck culling before/after.
- `stub/` — fake three.js / Clerk modules so the demo runs without network.
- `webgl1.html` — smoke test for animated shapes with WebGL 2 blocked. Add `?device` to test the device's smoke atlas and physical transmission, `?device&pi=1` for the lightweight player, or `?no-half-float` to test without half-float textures and framebuffers.
- `classify_layers.mjs` — two-layer `/api/classify` (shape + task layer, fallbacks, `?check=1`) against fake providers: `node build/tests/classify_layers.mjs`.
- `*.mjs` — earlier API tests (`serve.mjs` is a local mock server).

## App pages (`build/app/`)

Moved here from the project files (adhd-demo/) on 2026-12-08 so the lab, the app and the device build from one repo.
`python3 build/app/build.py` writes `task-matter-deploy/tasks.html` and `planner.html` (it refreshes the shape kit inside `planner.src.html` from `shapekit.js`);
then `python3 build/device/build.py`, because /device copies the kit out of planner.html. Order after a renderer change: parts → app → device.
