# Task Matter — notes for agents working on main

- `task-matter-deploy/` is what Vercel serves (push to main = production). Most of it is generated: edit `build/`, then rebuild
  (order and file map in [build/README.md](build/README.md)). Commit sources and generated files together.
- The lab, phone app, planner and /tasks run `matter-core.js` (three r187, **WebGL 2**). Keep it that way.
- The round player on the Raspberry Pi (`/play`, `/device` on a Pi) runs `matter-core-pi.js` (three r160, **WebGL 1**), built by
  `python3 build/pi/build.py` after every `build/parts/build.py` run. It carries 박진's `jinpark` branch work.
  **Before changing shaders, materials, insides or the player, read [build/pi/JINPARK.md](build/pi/JINPARK.md)** and run
  `build/tests/webgl1.html` (all four query sets listed there must PASS): shaders that work on a laptop very often fail in the
  Pi's browser (GLSL ES 1.00 only, no `dFdx`/`dFdy` without OES_standard_derivatives, no 3D textures, no half-float targets).
- One shape rule for lab, app and device (TMBlob in `build/parts/task-blob.js`): never fork it per surface, and never draw a task
  on one surface with another material or inside than the lab gave it.
- Collaborator 박진 works on branch `jinpark` (public preview task-matter-parkjin.vercel.app). There every page runs WebGL 1;
  bring changes from it to main only through the Pi build above.
