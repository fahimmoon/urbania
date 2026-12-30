---
name: city-sim-npcs
description: Standards for autonomous Cities: Skylines residence growth, citizen lifecycle, Police arrests, Fire spread, Hospital beds, deathcare, and InstancedMesh pedestrians.
---

# Autonomous Simulation & NPCs Skill

- **Decoupled 1 Hz Tick**: Store `Residence`, `Shop`, `Station`, `Citizen`, and `Incident` state in plain TS objects/arrays updated on a `1 Hz` accumulator scaled by Sim Speed (`0x/1x/2x/3x`). Never include manual test/trigger buttons.
- **Emergency Loops**:
  - Police (`civic_police_01`): Patrols reduce crime within `28m`; arrests load 1–2 suspects and transport them to Holding Cells (`X / 16`) with timed release.
  - Fire (`civic_fire_01`): Dynamic `fireIntensity` & `structuralDamage`; spreads within `18m` if `>= 65%`; fire engines suppress with animated water jet; `100%` damage creates Burned-Out Ruin.
  - Hospital (`civic_hospital_01`): Ambulances transport critical patients to Hospital Beds (`X / 40`) until recovered; senior deathcare clears deceased households so new families move in.
- **2-Draw-Call Sidewalk Pedestrians**: Route walking citizens (`<= 75m`) strictly on outer sidewalk lanes (`y = 0.13m`) and crosswalks. Render up to `48` pedestrians via 2 `InstancedMesh` pools (torso/legs + head) using 1 scratch `Object3D` and `count = activeCount`.
- **Keywords**: plain-object state separation, decoupled fixed-timestep accumulator, finite state machine (FSM), InstancedMesh batching, rate-limited A* pathfinding, deferred post-loop despawn queue.
