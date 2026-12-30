---
name: city-traffic-lanes
description: Standards for the 1D directed lane graph, dead-end and mid-road U-turns, IDM car following, intersection right-of-way, and safe vehicle despawning.
---

# City Traffic & Lane Graph Skill

- **1D Per-Frame Lane Buckets**: Clear and rebuild pooled `edgeBuckets: Map<string, Vehicle[]>` at the start of `update(dt)` strictly from live, active vehicles on road edges, sorted ascending by `v.s`. Defer all despawns to a post-loop `despawnQueue` so no iteration ever reads an undefined entry.
- **Exact `halfLength` Bumper Spacing**: Walk `currentEdge -> connector -> nextEdge` (up to `28m`) and compute `bumperGap = chainDist - (ego.halfLength + leader.halfLength)`. Standstill `s0 = 1.8m`, hard zero-speed clamp at `<= 1.2m`. Never brake for opposing-lane cars or parked lot vehicles.
- **U-Turns**: Generate real directed semicircular U-turn Bezier edges at every Degree-1 dead-end, every `~70m` on `road_4lane >= 75m` (median cutout), and every `~80m` on `road_2lane >= 90m` (dashed turning break).
- **Zero Lane Parking**: Civilian vehicles never park in travel lanes; they pull toward driveway aprons and despawn in `0.35s`. Cap simultaneous street vehicles at `30`, rate-limit `A*` to `2` queries/frame, and auto-clear stuck non-red-light vehicles after `6s`.
- **Keywords**: 1D arc-length directed lane graph, IDM car-following model, bounding half-length bumper gap, rate-limited A* pathfinding, plain-object state separation, deferred post-loop despawn queue, finite state machine (FSM).
