# Halden Row 14B: scroll-driven 3D apartment

An immersive real-estate site. Scroll to watch a blueprint turn into a built apartment, then fly through it and step outside to see the whole building, in day or night.

**Stack:** React + Vite, Three.js, React Three Fiber, Drei, GSAP + ScrollTrigger, Framer Motion, Tailwind CSS, GLB/GLTF models.

## Run it

    npm install
    npm run dev        # http://localhost:5173
    npm run build

Node 18+ (tested on v22). Run the commands from the project root (the folder that contains `package.json`, `index.html`, `src/` and `public/`).

## The story (scroll sections)

| # | Section | What happens |
|---|---------|--------------|
| 0 | Hero | An angled drafting table, a blueprint that unrolls, tools settling around it, then a camera move as plan lines trace across the paper |
| 1 | Blueprint | CAD lines and room labels draw themselves |
| 2 | Foundation and walls | Slab rises, exterior and interior walls grow |
| 3 | Rooms | Interior partitions, door frames |
| 4 | Glass and doors | Glazing slides in, doors hang and open |
| 5 | Finishes and furniture | Floors, materials, then furniture drops in |
| 6 | Lighting | Lamps and pendants switch on, ceiling comes back |
| 7 | Cinematic fly-through | Camera travels through every room |
| 8 | Exterior reveal | Ground, five more storeys, canopy, plants, skyline |
| 9 | Closing | Call to action |

Section heights live in `src/lib/timing.js` (`VH`). Every animation is a `[from, to]` scroll window built from those heights, so text and 3D stay aligned.

## Controls

| Action | How |
|--------|-----|
| Scroll | Moves through the story |
| **Drag** (mouse) | Look around. Inside rooms the camera turns its head, outside it orbits the building. Fades back to the path as you scroll on |
| **Zoom** | `Ctrl + scroll`, `Shift + scroll`, trackpad pinch, `+` / `-` keys, or the buttons bottom-right (1x to 3.5x). `0` or the `1x` button resets |
| Double-click | Reset look and zoom |
| **Hover furniture** | Only the part under the pointer reacts (see below) |
| Day / Night | Button in the top bar. Works on the exterior skyline and the building |
| Blueprint / Completed | Jump to the start or the finished apartment |
| Play tour / Restart | Auto-scroll the fly-through |
| Room buttons | Living and dining, Kitchen, Bedroom, Bathroom, Balcony camera views |

Drag is mouse/pen only. On touch screens a finger drag scrolls the page.

## What is in the apartment (96 m2, one bedroom plus balcony)

- **Living and dining:** sofa, coffee table with lamp, armchair, floor lamp, TV stand, bookshelf, rug, plant, dining table with four chairs and pendant lights.
- **Kitchen:** marble and wood island, refrigerator and counter on the east wall.
- **Bedroom:** bed with its headboard on the door wall, art above the bed, bedside table with lamp, two wardrobe cabinets.
- **Bathroom:** vanity with wall mirror, two wall lamps with matching lights, bathtub, toilet.
- **Balcony:** two lounge chairs, planters, glass railing.

## Building and exterior

- Five storeys above the foundation and the 4th-floor apartment: ribbon windows on every face (one long glass band split by thin mullions), brown slab bands, roof with a plant room.
- The apartment's own windows use the same sizes and frames as the floors above and below. A solid wall stays behind the bathroom and the balcony is open.
- Surrounding plot: GLB flowering plants, a path and entrance canopy, plus procedural tree belts, campus streets and four windowed neighboring buildings with rooftop equipment. This designed context is illustrative, informed by the supplied map location; it is not live map data or a precise 3D capture.
- **Skyline (`Skyline.jsx`):** sky dome, sun and moon, stars, clouds, outer ring road with street lamps and moving cars, and a ring of 78 towers. At night the windows light up, tower tops blink red, and dusk passes through an orange horizon.

## Hover interactions

Every GLB is cut into loose parts when it loads (cushions, legs, pillows, shades, books). Hover works during the fly-through, once the furniture is in place.

- **Most models:** the part under the pointer squashes, pops outward and wobbles like jelly. Neighbouring parts follow a little. At most 24 parts per model, with the smallest pieces joined to the nearest big one.
- **Bookshelf:** each book slides out and tilts on its own (about 135 books).
- **Off:** pendants, rug, door.
- Code: `src/lib/hover.js` (splitting and registry), `src/components/HoverController.jsx` (ray-casting and spring animation).

## Loader

The loading screen covers only the initial 3D startup. Furniture and doors begin loading shortly before their story stages, and exterior plants load before the exterior reveal. Procedural boxes (and round-tree fallbacks) stay visible until each GLB arrives; a small status badge reports model downloads. A 40-second cap prevents the initial screen from hanging on a slow connection.

## 3D models (`public/models/`)

Files must be named exactly like this (underscores, case-sensitive). A missing or misnamed file shows a box instead, plus a red list bottom-right and a console message.

The hero tabletop is assembled from the individual table, plan, and drafting-tool GLBs in `public/models/`. `TabletopStage.jsx` links the paper rollout, camera move, and blueprint line drawing to scroll progress; the blueprint PNG fades in over the drawn lines. `Oak table.glb` is used for the scene, while `Draft Table.glb` is available as an alternative.

| File | Used for |
|------|----------|
| sofa.glb, coffeeTable.glb, armchair.glb, floorLamp.glb | Living room |
| shelf.glb | Bookshelf (**do not compress or simplify**, books need their detail) |
| rug.glb, plant.glb, art.glb | Decor |
| Dining_table.glb, Dining_Chair.glb, pendants.glb | Dining |
| Contemporary_Integrated_LED_TV_Stand.glb | TV unit |
| Marble_Wood_Kitchen_Island.glb, Refrigerator.glb | Kitchen |
| Master_Bed.glb, Bedroom_sidetables.glb, Fancy_lamp.glb, Cabinet.glb | Bedroom |
| Light_Wood_Vanity_sinc.glb, WallMirror.glb, wall_lamp.glb, Bathtub.glb, Toilet.glb | Bathroom |
| Rest_Chairs.glb | Balcony lounge chairs |
| Door.glb | Interior doors |
| Tropical_Flowering_Plant.glb | Exterior plants and trees |

Not used right now: `Single Bed.glb`, `Black_Leather_Kitchen_Island.glb`. Keep raw originals outside `public/models`.

### Compress heavy models first

Several source models are large. Optimize the models actually used by the app before deploying. Keep the original files outside `public/models` until the optimized models have been checked in the app. This preset compresses geometry without simplifying it, reduces textures to 1024 px/WebP, and preserves model node structure used by hover interactions:

    npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --meshopt-level medium --texture-compress webp --texture-size 1024 --simplify false --flatten false --instance false --join false --palette false

If a model is still too large, consider geometry simplification separately and inspect the result closely; small parts are needed for the hover effect. Do not overwrite the original until the model has been validated.

### How a model is placed

`src/animations/furnitureData.js` lists every item. Each GLB entry has `file`, `fit` (scale to a real size on one axis), optional `at` (offset), `rot`, `align: 'top'` (hang from ceiling) and `emissive` (material-name prefixes that glow with the lamps). The procedural boxes beside each entry are the fallback and are hidden once the GLB loads. Orientation is a per-model quirk: if something faces the wrong way, change `rot` on that GLB entry only.

## Structure

    src/lib/          timing.js (scroll windows), state.js, scroll.js, rooms.js,
                      look.js (drag + zoom), hover.js (part splitting), sky.js (day/night palette)
    src/animations/   cameraTimeline.js, constructionTimeline.js, furnitureData.js
    src/components/   ExperienceCanvas, ApartmentModel, BlueprintLayer, FoundationBuilder,
                      WallAssembly (walls, window openings, doors), FurnitureAssembly (GLB loader),
                      MaterialTransition, LightingController, CameraController,
                      ScrollAnimationController, InteractiveHotspots, StorySection,
                      FinalReveal (building exterior), Skyline, HoverController, Controls
    src/hooks/        useCameraAnimation.js (path + drag offset + zoom)
    src/sections/     the six scroll sections
    src/data/rooms.js room info and camera views

## Troubleshooting

- **"Unexpected token '<' ... not valid JSON" for a model:** the file is missing or misnamed in `public/models`. The dev server answers with an HTML page. Fix the name and hard-refresh (`Ctrl + Shift + R`).
- **Loader stays long:** heavy uncompressed GLBs. Compress them as above.
- **Black or blinking edges on walls:** two surfaces sit on the same plane. Offset one by about 1 cm.
- **Model faces the wrong way:** adjust `rot` on its entry in `furnitureData.js`.
- **Slow on a weak GPU:** lower the number of towers in `Skyline.jsx` (`n = 78`) or `MAX_PARTS` in `hover.js`.
- **Two copies of the project:** run `npm run dev` from the folder you edit. An old server on another port may serve an older copy.
