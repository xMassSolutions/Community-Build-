# PROJECT QUALITY STANDARD — 3D assets

Established 2026-12-18. This is the standing bar for **every 3D asset in this
project going forward** — characters, props and sets — not a one-off brief.
Each asset keeps its own design, identity and silhouette; the finish pass is
what changes.

> "Improve the existing 3D model while preserving its original design, identity,
> proportions, and overall structure." — original brief, queued 2026-12-18.

## Objective
Turn the existing procedural character into a significantly more detailed,
realistic, visually appealing, professionally finished 3D asset — without
redesigning it, removing elements, or changing the recognizable silhouette.

## Non-negotiables
- No redesign, no new concept, no change to identity or silhouette.
- No existing element removed or fundamentally changed.
- No gratuitous detail; clean and optimized for production.
- The character stays the same woman: heavy-set, East Asian, orange jumpsuit,
  black hair in a low bun.

## Interpretation for this asset
The current character is deliberately stylized low-poly, built from primitives
on a joint hierarchy. "Realism" here means **production-quality stylized PBR**
— clean continuous surfaces, real bevels, correct material response, no
intersections or sphere seams — not a photoreal human. Keep the proportions and
the face recipe.

## Two build paths (decide first, next session)
**A. Hybrid Blender part library — recommended.**
Sculpt/retopo the head, hands, shoes and torso shell in Blender for clean
topology and bevels; export a GLB with named parts; attach those meshes to the
existing joint pivots in `character.js`. Keeps the procedural walk/sit/photo
drivers and the 20 s timeline intact.
**B. Pure Three.js polish.**
Higher-resolution lathes, rounded/chamfered shapes, merged geometry, PBR
materials + env map. Faster, no DCC dependency, but cannot deliver true
topology or soft bevels.

Do not swap to a fully skinned GLB animation system unless the pose timeline is
re-verified end to end.

## Punch list
### 1. Baseline audit
Isolate the character on a neutral turntable. Render front, 3/4, profile, back,
head close-up, hands, shoes. Mark every intersection and hard seam before
touching geometry.

### 2. Geometry
- Merge torso lathe + belly + bust + pelvis into one continuous surface; no
  visible sphere intersections.
- Blend shoulders, elbows, knees, hips: replace sphere caps with filleted
  transitions; keep the same joint pivots.
- Hands: palm, four fingers, thumb; relaxed pose that can hold the photo.
- Shoes: proper last, beveled sole, toe cap, tread.
- Head: continuous skull/cheek/jaw surface; eyelids as a fold rather than a
  black box; shaped ears; neck blending into the collar.
- Hair: cap with a part line, low bun, tie, loose strands; no helmet edge.
- Remove all coplanar/z-fighting decals by insetting them or using decal
  offsets.

### 3. Details (subtle)
Zipper teeth + pull, collar, chest pocket, cuff seams, waist seam, stencil,
badge, stitching, knee/elbow creases, sole tread, earrings, hair tie. No
gratuitous buckles or pouches.

### 4. Materials (PBR)
- Jumpsuit: cotton twill — roughness ~0.85, sheen low, normal/bump, slight
  albedo variation; metalness 0.
- Skin: roughness ~0.55, warm; micro-normal only, no plastic clearcoat.
- Hair: roughness ~0.35, anisotropic highlight, near-black with a brown undertone.
- Metal: gold earrings, steel fixtures; correct metalness 1.0.
- Shoes: rubber/leather — roughness 0.5, no metal.
- Add a low-intensity `PMREM RoomEnvironment` for specular response; keep the
  dusk grade in-scene so it does not wash out.

### 5. Textures
2K fabric albedo/normal/roughness; 1K skin micro-normal; 2K concrete for the
cell. No visible tiling: vary UV scale/rotation per surface, bake if Blender is
used. Remove the current canvas artifacts.

### 6. Edges
2–4 mm bevels on every hard edge (badge, cuffs, soles, door frame, props);
rounded boxes for boxy props. Nothing knife-sharp.

### 7. Proportions
Hold the existing ratios: hips wider than shoulders, head ~1/6.5 height, hands
and feet as built. Only correct visible inconsistencies; do not "fix" the
silhouette.

### 8. Optimization
Target 80–120k tris for the character; merge static parts by material; max 2K
maps; 60 fps at 1280×720; one shadow-casting light; no per-frame allocations.

### 9. Integration
One shared `character.js` for both scenes (remove the duplicate inline builder
from `scene.js`). Pivots unchanged so `walkPose` / `sitPose` / photo / recline
still drive it. Re-verify the walk loop, the seated pose, and the close-up.

### 10. Verification
Turntable renders + in-scene frames at the middle of every shot; check hands,
neck, hips, knees, and the photo beat; no clipping, no z-fighting, stable
normals. Then re-render the 20 s MP4.

## Acceptance criteria
- Recognizably the same character, same proportions, same outfit.
- No visible intersections in any pose used by either scene.
- Materials read as fabric, skin, hair, rubber, metal — not flat colors.
- Edges catch light; no knife edges.
- Clean silhouette at 720p and in the close-up.
- Both scenes still run without errors; MP4 renders.

## Next-session order
1. Merge/review `enhance/pass-1` (character + lighting edits already committed).
2. Choose path A or B above.
3. Baseline turntable + intersection audit.
4. Geometry → materials → textures → details → verification.
5. Update both scenes, render, commit.
