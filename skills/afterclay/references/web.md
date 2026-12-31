# Web, apps and games (three.js)

## Start
```
npm i three && npm i -D vite playwright-core
```
Copy `assets/kit/` into the project (`afterclay.js` is the kit, the three other files are a working starter). Run `npx vite`, open the page, then replace `world.js`.
Existing project (React, Svelte, Vue, plain): copy only `afterclay.js` and create the stage when the canvas is mounted. Call `stage.stop()` when it leaves.

## A world
```js
export function createWorld(stage) {
  // build with stage.shared
  return { scene, camera, fov: 30,
    look: { bloom: .2, threshold: 1.2, exposure: 1.1, tint: [1, 1, 1] },     // layer 7
    apply(u) { /* u.acSun, u.acDensity, u.acAir, u.acAirSun: layer 5 */ },
    update(t, dt, coats, pointer) { /* layer 6: move things and the camera from t */ } };
}
```
`update` should depend on `t`, not on the frame before, so a picture can be taken twice.

## The kit
| Call | Use |
|---|---|
| `coat(material, shared, { matter })` | Gives a MeshStandard or MeshPhysical material the seven layers. `matter` is GLSL that edits `diffuseColor.rgb`, `roughnessFactor`, `metalnessFactor`, `acH` (height in metres) from `P` (object space) and `W` (world) |
| `shader(shared, { vertex, fragment, uniforms })` | Raw shader for water, grass, leaves, rain. End with `gl_FragColor=vec4(acFinish(real,normal,worldPos),1.)`. `c_light`, `c_reflection`… switch the layers inside |
| `sculpt(f, min, max, cell)` + `sdf` | Model by adding and carving volumes: `ball, egg, limb, join, carve`. One smooth skin. The best way to get organic shapes |
| `sdf.curve(points)` then `sdf.path(p, curve)` | Smooth pipe of changing radius: handles, spouts, tails, roots |
| `loft(rings)`, `rod(a, b, r)` | Hulls, trunks, lugs; cables, branches, posts |
| `skyDome(shared, glsl)` | `vec3 sky(vec3 dir)`; becomes a studio backdrop in clay |
| `bakeEnv(renderer, cards)` | Light boxes for reflections: `[x,y,z, width,height, r,g,b]` |
| `makeRain(shared, …)` | Streaked drops that catch the lights you describe |
| `acNoise, acFbm, acHash` | Noise, already available in every fragment shader |

**A long page that scrolls.** Never draw a heavy live scene behind the text: people feel every late frame.
- Photograph the scene once per state, with its depth, and draw that as one rectangle. Move the camera with a *blurred* depth map: a sharp one tears the edges.
- Keep live scenes in sections of their own. Run them in a worker with `OffscreenCanvas`, start them when the scroll rests, stop them when they leave the screen. On phones, start on a tap.
- Measure positions on resize, never while scrolling. Change one state into the next with one wide, soft wave. Hard seams and many fronts at once look like a bug.

Heavy scene? `await stage.prepare(world)` compiles it in the background and draws it once out of sight, while a still picture is shown. If the world bakes something, give it `warm()`: `prepare` waits for it. Show a moving sign after 150 ms, then fade from the picture to the scene: never cut.

**Sharp picture.** The kit draws, sharpens and enlarges to the real pixels of the screen. When a device struggles it gives up smoothing first, resolution last. `look` also takes `sharp` (default is fine), `grain` and `fringe` (both 0: they look like a bad video). `new Stage(canvas, { floor: .66 })` sets the lowest resolution allowed.

Showing the layers: `stage.peel(p)` removes them one by one (0 all on, 7 drawing), `stage.slices()` shows all states side by side, `stage.setCoats(n)` switches them globally. In the address bar, with `testable()`: `?layers=0..7`, `?slices`.

## Recipes that work
- **Sun through trees**: draw the sun's depth once in a texture, march the view ray through a blurred mask of canopy gaps. See `forest.js` in the repository.
- **Wet ground**: dark colour + low roughness in patches, never everywhere. Puddle edges come from noise with a hard step.
- **Night street**: put the lamps in GLSL, one function that sums them, and use it for walls, ground and rain alike.
- **Windows**: trace a fake room behind the glass (interior mapping). A flat yellow rectangle always looks fake.
- **Water**: a sum of waves in the vertex shader, the same function in JS to float the boat, foam where waves pinch.
- **Grass, leaves**: one instanced blade bent in the vertex shader, light that passes *through* it when you face the sun.
- **Brushed metal**: noise stretched ×200 in one direction, in roughness more than in colour.

## Site, app or game
- **Site**: scroll drives a number from 0 to 1, smoothed; never move the page yourself. Pause when the canvas is off screen. Provide a still picture.
- **Product viewer**: drag to turn with inertia, limits on tilt, return to the best angle.
- **Game**: fixed time step for physics, keys *and* touch buttons, camera that lags behind the subject. Get control right in clay before adding light.

## Speed
Target 60 fps on a normal laptop. The kit lowers its resolution when it cannot follow (`stage.scale`), and `stage.low` is true on phones: use it to halve instance counts.
Look first at: overdraw of transparent things, shadow map size, triangles above 3 million, `for` loops in shaders. Merge static meshes, instance what repeats. One canvas per page.

## Traps
- GLSL on Windows: write `vec3(1.,0.,0.)`, not `vec3(1,0,0)` mixed with floats; no `?:` between samplers.
- Rain, leaves and petals vanish if back faces are culled: `side: THREE.DoubleSide`.
- Black dots or dashes are NaN: at mesh edges a varying can go slightly past 0 or 1. Write `pow(max(1.-y,0.),2.)`, never `pow(1.-y,2.)`. Same for `sqrt`, `log` and `normalize` of a zero vector.
- `sculpt` needs walls at least 3 cells thick. For cups, bowls and vases use `THREE.LatheGeometry`; keep `sculpt` for bodies.
- `Reflector` renders the scene twice: hide what the mirror does not need.
- A headless browser without a graphics card is slow: judge frame rate only on a real one.
