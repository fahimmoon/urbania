---
name: urbania-art-theme
description: Urbania's cozy illustrated + Modern Wood & Stone visual contract, StylizedMaterialFactory, and batched 1-draw-call architectural ink outlines.
---

# Urbania Cozy Illustrated Art Theme Skill

- **Single Source of Truth**: Every future building, prop, tree, and road module MUST import colors and material tokens from `src/theme/UrbaniaTheme.ts` (`URBANIA_THEME`) and instantiate materials via `src/theme/StylizedMaterialFactory.ts`. Never hardcode harsh neon colors, pitch-black metals, or un-themed materials.
- **Atmosphere & Terrain**: Sky/horizon fog `#d7e7f5`, sun `#fff4dc` (`1.35`), hemisphere `#c8e4ff`/`#7b8f68` (`0.85`), ACES Filmic exposure `1.05`, painterly meadow grass `#8ab86b`, cel-blue water `#65a8d4` with `#eef7fc` shoreline, and canopy palette (`#6f9e52`, `#82ab5a`, `#5b8547`, `#c49a52`).
- **Modern Wood & Stone Palette**: Travertine `#e8decb`, limestone `#a8a298`, honey cedar `#b87c4c`, walnut louvers `#7a4e2d`, terracotta roof `#c46647`, slate roof `#4f5966`, architectural steel `#363e4a` (`metalness: 0.16`, `roughness: 0.52`), warm window backing `#f2e4c9` (`emissive: 0x332618`), sky-tinted glass `#cbe2f2`.
- **Batched Ink Outlines (60 FPS)**: Every static building MUST run `optimizeStaticGroup` + `addArchitecturalOutlines(group)` (`EdgesGeometry` at `28°` in `#2c2824`, `opacity: 0.62`, `castShadow = false`, `receiveShadow = false`) so ink lines cost `<= 1` extra draw call per building with zero heavy post-processing passes.
- **Custom Roads**: Keep all road geometry and traffic strictly on Urbania's 1D directed lane graph while inheriting `URBANIA_THEME.roads` (`#4a5058` asphalt, `#ddd6c8` sidewalks, `#f0ece1` lane markings, `#e0b44c` centerlines).
