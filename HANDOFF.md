# HANDOFF — paused 2026-12-18

## Standing quality standard
`MODEL_REFINEMENT_BRIEF.md` is the bar for every 3D asset going forward
(characters, props, sets): preserve design and silhouette, continuous clean
geometry, bevels, PBR, higher-resolution textures, optimized mesh.

## What exists

### 1. ISLAND WALK (main, pushed)
`scene.js` / `index.html` — finished 20 s beach-walk scene (5 shots, loop).
Repo: https://github.com/xMassSolutions/Community-Build-
Commit: `a4d9b9c`

### 2. ISLAND WALK enhancement (branch `enhance/pass-1`, worktree `../island-walk-enhance`)
A subagent was stopped mid-pass at 11:58. Its `scene.js` edits (proportions, head,
lighting, render pipeline) are committed on the branch as a WIP checkpoint.
**Not verified, not merged, no MP4.** Check that it parses before using it.

### 3. CELL 082 (main, uncommitted WIP)
`cell.html` / `cell.js` / `character.js`.

A 20 s interior scene, four hard cuts:

| time | shot |
|---|---|
| 0–3.0 | corridor, through the door frame; she enters, door swings shut |
| 3.0–8.8 | quarters wide (fov 58) — bunk, window bars, sun pool |
| 8.8–15.0 | THE PHOTO — seated, lifts a snapshot, looks at it, then to the window |
| 15.0–20.0 | lights out — reclines, fluorescent stutters and dies, fade to black |

Built: cell shell, corridor, steel door with hatch/bars/082, barred window with
dusk backdrop, bunk + bedding, toilet/sink/mirror, shelf props, photos, tally
marks, ceiling tube + flicker, window spot + bar pool decal + shaft + dust,
contact shadow, seated/recline pose system, held photo prop, canvas HUD, title
card, deterministic `__frame(t)` export.

Run:
```
cd C:/Users/fennd/Desktop/island-walk
python -m http.server 8791 --bind 127.0.0.1
# http://127.0.0.1:8791/cell.html
```
Never use 8787 (user's gateway).

## Known issues in CELL 082
- The photo-holding gesture is not reading clearly — hands converge but the
  snapshot can look like a card/pen at some angles. Needs a pose/scale pass.
- Shot 3 was widened to fov 30 to include the hands; confirm framing.
- Room still reads dark in the wide; tube is at 7.0, exposure 1.12. Small
  increases only, or highlights clip.
- The window spot is placed just inside the opening (no shadow) + a floor bar
  decal. It does not cast real bar shadows; the decal supplies the pattern.
- The mirror uses a baked reflection texture; it previously read as a second
  window.
- No MP4, no poster, nothing committed for CELL yet.

## Queued for next session
**Model refinement brief — see `MODEL_REFINEMENT_BRIEF.md`.** User-supplied
spec, queued 2026-12-18, **not started**. Implement before the final render:
geometry cleanup, bevels, PBR materials, textures, subtle details, optimization
— preserving identity, proportions and silhouette.

## Next session order
0. Read `MODEL_REFINEMENT_BRIEF.md`; choose Blender hybrid vs pure Three.js.
1. Review `enhance/pass-1`; merge the character improvements into
   `character.js` (do not re-copy the old face).
2. Inspect the last cell frames (`cell_10_8.jpg`, `cell_6_2.jpg`).
3. Fix the seated/photo pose; verify from front, 3/4, profile.
4. Implement the model refinement; re-verify both scenes.
5. Grade pass, then render 480 frames at 24 fps and encode H.264.
6. Commit + push; update README.

## Debug hooks (cell.js)
`__scrub(t)`, `__frame(t)` (1280×720 JPEG data URL), `__cam(x,y,z,lx,ly,lz,fov,t)`,
`__setLight('sun'|'bounce'|'tube'|'fill', v)`, `__lights()`, `__state()`.
