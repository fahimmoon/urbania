---
name: city-perf-qa
description: Standards for 60 FPS GPU/CPU profiling, shadow/DPR budgets, HUD DOM throttling, and clean Hand vs Inspect camera input guards.
---

# Performance & UX QA Skill

- **Measure First**: Check `F3` overlay (`FPS`, `renderer.info.render.calls < 150`, `triangles`, flat `memory.geometries` and `memory.textures`).
- **Rendering**: Single `DirectionalLight` with `PCFShadowMap`, tight frustum, adaptive DPR (`1.25 -> 1.0 -> 0.85` if rolling FPS `< 42`), zero `backdrop-filter: blur()`.
- **Raycasting & Interaction**: Default tool is `'hand'` (free camera — zero 3D raycasts on `pointermove`, clicking buildings does nothing). Inspection requires explicit `'inspect'` tool + `< 5px` pointer movement guard + `event.target === renderer.domElement`.
- **HUD Throttling**: Throttle all live HUD updates to `2 Hz`; cache previous strings/values and mutate `textContent`/styles only when changed.
- **Performance Keywords**: per-material merged BufferGeometry, InstancedMesh batching, spatial chunk culling, zero per-frame heap allocations, adaptive devicePixelRatio, decoupled fixed-timestep accumulator, single directional PCFShadowMap, emissive-only accent lighting.
- **UI & Game Feel Keywords**: diegetic world-space feedback, tabular-nums typography, diff-only 2 Hz DOM updates, click-vs-drag threshold guard, smooth camera easing / damping, micro-interaction state transitions.
