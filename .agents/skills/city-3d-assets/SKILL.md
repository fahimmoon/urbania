---
name: city-3d-assets
description: Standards for building or editing Modern Wood & Stone 3D buildings, Pakistani emergency vehicles, PBR materials, UVs, and static mesh merging.
---

# City 3D Assets Skill

- **PBR Calibration (No HDR EnvMap)**: Dark steel, mullions, coping, and trim MUST use `0x2c323b`–`0x343b45`, `metalness: 0.14–0.28`, `roughness: 0.42–0.56`. Never crush surfaces to black.
- **3-Layer Outward Windows (All 4 Facades)**: `+0.03m` warm cream backing (`0xeae0cf`, `emissive: 0x2a2016`), `+0.065m` sky-tinted glass (`0xd8e8f5`, `opacity: 0.34`), `+0.095m` charcoal mullions (`0x343b45`). Mount wood louvers at `+0.11m` in front of warm glass.
- **World-Scaled UVs**: Scale `stoneWallTex`, `travertineTex`, and `woodWallTex` repeat proportionally to real wall width & height. Never mirror `ExtrudeGeometry` with `scale.x = -1`.
- **Ground Layering**: Grass `0.02m` (cut out under paving), road asphalt `0.06m`, lot asphalt `0.08m`, travertine plaza `0.085m` (flush under overhangs), sidewalk `0.11m`.
- **Draw Calls**: Merge static building meshes per material via `optimizeStaticGroup` (non-indexed, matched `position/normal/uv`). Set `castShadow = false` on mullions, louvers, bollards, planters, shrubs, solar cells, and vehicle wheels/lights.
- **Keywords**: physically based lighting (PBR), hemisphere sky/ground fill, contact ambient occlusion (baked AO), stylized architectural diorama, world-scaled UV tiling, non-coplanar layered glazing, ACES filmic tone mapping, soft atmospheric depth fog, color-graded daylight palette.
- **Prevent Blown-Out White & Overexposure**: Never use pure `#ffffff` on vehicles/aircraft; use light cool grey (`#cfd6de`–`#d8dee4`) so sky reflections remain visible. Keep `DirectionalLight` intensity in `1.2–1.8` and `HemisphereLight`/`AmbientLight` low (`0.3–0.5`) for strong light-to-shadow contrast; pair aircraft with dark asphalt tarmac (`#2b303a`) or rich ground textures.
- **Architectural Window Frames & Recessed Glass**: Never use bulbous canopies; build windshields from flat or gently curved multi-pane glass panels slightly recessed into the nose, separated by solid painted metal pillars/frames with a visible dark cockpit interior (dashboard, glare shield, pilot seats) behind the glass.
- **Mechanical & Panel Line Detail**: Generate procedural `CanvasTexture` maps (`map`, `normalMap`/`bumpMap`, `roughnessMap`) with crisp panel lines, ring seams, passenger door outlines, and rivets; add metallic silver wing leading edges, flap/aileron seams, and port-red/starboard-green wingtip navigation lights.
- **Landing Gear & Contact AO**: Build multi-part oleo struts (housing, chrome piston, torque links, hubs, tires) and place a soft dark radial-gradient contact shadow plane underneath wheels/fuselage so models look heavy and planted.
