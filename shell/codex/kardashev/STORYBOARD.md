# Starship Claudia — voyage storyboard

K0004 discussion draft, not implemented. Human visual reference: OrbitalConstruction “Accreted habitation” dropdown, rendered white/grey modular station with amber practical lights, dark service hardware and ports. This is Expedition E2, not Original V1.65 archive. Exact source: bonoj/OrbitalConstruction index.html blob fa8288ab3c680f90053723ca0217d6a67c7aacac. User's screenshot is the aesthetic reference; do not publish the uploaded image.

## Architecture

Extract the E2 factory as a scoped reusable module: catalog, portsFor, frameQ, safeDetail, part/batching/flush, material shader, pressure/junction/platform/structure/machine/end bodies, make, align, connect, detach, inspect. Adapt moduleRoot, seeded RNG, texture/detail toggles, dirty notifications and host lighting; omit DOM, legacy station, interior, renderer ownership, selection UI and globals. Preserve exact component geometry and procedural finish; validate original habitat and yard compositions before making derivative designs. Distinguish source reuse from lookalike reconstruction. Render the reference assembly under comparable lighting and camera; confirm actual port gap and facing, material appearance, batches and draw calls. No full engine fork.

Use a common catalog for Claudia, stationary yard, cargo ferries, service drones. Small craft are compact configurations at their own consistent scale, not giant station clones with mismatched docking sizes; define separate vehicle cargo/grapple interface when necessary. Ship is elongated asymmetric accretion around a stable cinema module, not an unchanged habitat station. Remove local Hermeticon shell/ring from primary scene, preserve shared Arcana unchanged. Keep same official iframe, module-local world transform and depth proxy; retain Watch and native controls. Pinch zoom is observation, not physical growth.

## Score and storyboard

| Time | Scene | Visible action |
|---|---|---|
| 0–15 | Earth / seed | Cinema readable at close range; inhabited compact seed in orbit, Earth limb slowly drifts behind, yard and service craft visible on zoom out. |
| 15–44 | Industrial overture | Yard activity builds progressively; show materials, cranes and a few small tugs moving between existing berths. No weapons or destructive demonstration. |
| 44–75 | Planetary ambition | Pull back gently to reveal construction neighborhood; tugs transport first keel and pressure modules from yard staging slots, align interfaces, attach. Earth recedes through camera/context transition. |
| 75–92 | Cislunar industry | Moon and material shipments contextualize expansion; cargo routes have origins, destinations and return legs. Optional light-time signal, not literal compressed travel time. |
| 92–126 | Solar frontier | Sol grows prominent in the context frame; deploy collector and radiator assemblies, small swarm craft depart. Warm sunlight and visible energy collection; no arbitrary luminous disc. |
| 126–142 | Outward passage | Yard falls behind, Claudia departs with her own service craft; relative background movement conveys voyage without changing module dimensions. |
| 142–149 | Remember the flame | Return visual emphasis to original cinema/ember; do not dismantle or reset accumulated ship. |
| 149–198 | Belt and beyond | Dispersed rock and ice; ferries collect identifiable cargo and return to receiving berth. Fabrication continues. Galactic horizon is speculative framing, not instant real interstellar transport. |

Cue times from supplied transcript; scene transitions smooth and overlap. Use song-time deterministic state so seeks reconstruct custody, attachment and scene state; use per-frame rendering and easing. User orbit/zoom overrides automatic framing, with explicit recenter. Keep cinema at usable projected size in close view, not mandatory overlay. Actual Earth–Moon–Sol–belt distances and times are compressed illustrations; no false physical scale claims.

## Construction mechanism

Start with actual staged modules in a visible E2 construction yard, not hidden chunks spawned at arbitrary origins. Each cargo has unique ID, source slot, destination port, carrier, state and reservation. Flow: staged → claimed → grappled → in transit → approach → aligned → attached; tug releases and returns. Each carried object shares tug/grapple transform. End attachment uses actual E2 interface solver and validates gap/facing, occupancy and parent existence. No duplicate cargo or material appearing on arrival. For raw ice/stone, later add counted inventory and processing into components. Do not label prebuilt cargo hauling as raw-material fabrication.

Ice crown removed from proposed baseline. Later ice can form physically attached shielding/storage slabs with purpose, finite material supply, and a support frame; no arbitrary clump. First prove dock and cargo leg. Keep actors small and readable with gentle acceleration/deceleration, orientation changes and visible navigation lights. Avoid enormous actor counts; reuse batches and geometry.

## Acceptance sequence

1. E2 extraction fidelity: source identity and two original compositions, port/attachment checks, material and batching parity; human visual comparison.
2. Single coherent seed + yard + one tug + one real staged module transfer; cinema local anchor; no ring; no free-floating phantom cargo. Seek replay reconstructs the same state. 
3. Expand storyboard and contextual scale transitions only after transfer works. Add further craft, material custody and optional astronomy later.
4. Runtime Eye: extend bounded packet with scene/frame, ship and yard transforms, selected module/port IDs, cargo/carrier/state/position, gap/facing, inventory counts, render pacing. Compact selected sample, no personal data or unbounded graph. Distinguish telemetry and actual screenshot evidence.

This is a proposed sequence for future arrows, not a claim of shipped behavior.
