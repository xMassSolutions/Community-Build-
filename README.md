# ISLAND WALK — 20s

A self-contained Three.js short, no build step. A heavy-set woman in an orange jumpsuit walks a
beach path on a prison island at dusk. Twenty-second seamless loop, five camera
setups, entirely procedural — no models, no textures, no audio files.

## Run

ES modules won't load from `file://`, so serve the folder:

```bash
python -m http.server 8787
# open http://localhost:8787
```

Three.js r169 loads from jsDelivr, so the page needs a network connection.

## Controls

| Key | Action |
| --- | --- |
| click / space | pause / play |
| R | restart |
| F | fullscreen |
| H | toggle the HUD hint |

## What's in it

- **Character** — built from primitives and a lathed torso, rigged as a
  hierarchy (hips → torso → head, shoulders → elbows, hips → knees → feet) and
  animated procedurally: 16 exact walk cycles in 20 seconds, so the loop is
  frame-perfect. Waddle, hip sway, belly and bun inertia, blinks, and a head
  turn to camera in the final shot.
- **Environment** — shader sky and sea, displaced dunes, chain-link with razor
  coils, three watchtowers with sweeping volumetric searchlights, cellblocks,
  Quonset huts, palms, floodlights, birds, dust, a patrol boat, distant
  headlands.
- **Look** — ACES tone mapping, bloom, fog, 2.39:1 letterbox, procedural grain
  and vignette, title card and timecode.

## Quality standard

Every 3D asset going forward — characters, props, sets — gets the finish pass in
[`MODEL_REFINEMENT_BRIEF.md`](MODEL_REFINEMENT_BRIEF.md): preserve the design and
silhouette, continuous clean geometry, 2–4 mm bevels, PBR materials,
higher-resolution textures, and an optimized mesh. This is the project bar, not
a one-off.

## Status

Work in progress. Character likeness and colour grade are still being
iterated; the 20-second MP4 render is pending.

## Stack

Three.js r169 (ESM via CDN), custom GLSL for sky / water / light shafts,
EffectComposer + UnrealBloomPass + OutputPass. No build step.
