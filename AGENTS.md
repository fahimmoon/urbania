# Project Rules — Modern Wood & Stone 3D City Builder

## Hard Constraints
- Local workspace edits ONLY. NEVER run `git commit` or `git push`.
- Run `npm run build` (or `npx tsc --noEmit`) after edits and fix all TypeScript errors before finishing.
- Read ONLY the specific files needed for the current task; do not scan `archive_karakoram_v1/` or unrelated modules.
- Keep final summaries to 4–6 concise bullets (edited files + verified checks).

## Performance Budget (Non-Negotiable)
- Target 60 FPS, `< 150` draw calls (`renderer.info.render.calls`), flat geometry/texture memory.
- One shadow-casting `DirectionalLight` (`PCFShadowMap`), zero `PointLight`s on vehicles/buildings, zero `backdrop-filter: blur()` in HUD CSS.
- Zero per-frame `new THREE.Vector3/Quaternion/Matrix4` allocations in `update(dt)`.
- Decouple simulation ticks to `1 Hz` and HUD DOM updates to `2 Hz` (update `textContent`/styles only when values change).

## Authoritative Docs & Skills
- Full architecture & dimensions: `docs/CITY_BUILDER_MASTER_SPEC.md`
- Load the matching skill in `.agents/skills/` before editing:
  - `urbania-art-theme` — cozy illustrated + Modern Wood & Stone tokens, `StylizedMaterialFactory`, ink outlines
  - `city-3d-assets` — buildings, vehicles, textures, PBR, UVs
  - `city-traffic-lanes` — road network, U-turns, 1D lane graph, traffic AI
  - `city-sim-npcs` — residences, citizens, police/fire/hospital loops, pedestrians
  - `city-perf-qa` — FPS profiling, draw calls, raycasting, HUD interaction guards

## Project Design & Engineering Keywords
- **Graphics & Atmosphere**: physically based lighting (PBR), hemisphere sky/ground fill, contact ambient occlusion (baked AO), stylized architectural diorama, world-scaled UV tiling, non-coplanar layered glazing, ACES filmic tone mapping, soft atmospheric depth fog, color-graded daylight palette.
- **60 FPS Performance**: per-material merged BufferGeometry, InstancedMesh batching, spatial chunk culling, zero per-frame heap allocations, adaptive devicePixelRatio, decoupled fixed-timestep accumulator, single directional PCFShadowMap, emissive-only accent lighting.
- **Traffic & Simulation**: 1D arc-length directed lane graph, IDM car-following model, bounding half-length bumper gap, rate-limited A* pathfinding, plain-object state separation, deferred post-loop despawn queue, finite state machine (FSM).
- **UI & Game Feel**: diegetic world-space feedback, tabular-nums typography, diff-only 2 Hz DOM updates, click-vs-drag threshold guard, smooth camera easing / damping, micro-interaction state transitions.
