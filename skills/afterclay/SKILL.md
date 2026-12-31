---
name: afterclay
description: Build realistic 3D scenes in code, one layer at a time, from grey clay to real. Uses three.js for websites, apps and games, or Blender Cycles for images and films. Use whenever someone wants realistic, photorealistic or cinematic 3D, a 3D hero or scroll scene, a product viewer, a small 3D game or world, water, rain, forest, city, vehicle, object, a Blender render or animation, or says their 3D looks fake, flat, plastic or like a video game. Also for pausing, resuming or following a render. French triggers - rendu 3D, scène 3D réaliste, photoréaliste, 3D pour mon site, jeu 3D, animation Blender, objet en 3D, ma 3D fait fausse, mettre le rendu en pause. Not for flat 2D illustration, charts or CAD parts to manufacture.
license: Apache-2.0
metadata:
  version: "1.1.0"
---

# Afterclay

Start with grey clay. Add one layer at a time. Look at a picture before adding the next.

| # | Layer | Question it answers | Move on when |
|---|---|---|---|
| 1 | **Form** | Is the shape right in plain grey? | You recognise the subject and its scale with no colour |
| 2 | **Matter** | What is it made of? | No surface has a single flat colour or a single roughness |
| 3 | **Light** | Where does the light come from? | One source clearly wins, and shadows touch the ground |
| 4 | **Reflection** | What does it give back? | Wet, metal and stone can be told apart |
| 5 | **Air** | How far is it? | Far things are paler than near things |
| 6 | **Motion** | Does it have weight? | Nothing moves at constant speed or in perfect sync |
| 7 | **Lens** | Which camera saw it? | You barely notice the effect, and miss it when it is off |

**The rule:** a defect belongs to the lowest layer where it is visible. Fix it there. Never hide a bad form under bloom, fog or darkness.

## 1. Choose the engine

- **Web, app, game, anything people can touch** → three.js. Read [references/web.md](references/web.md). Blender is not needed.
- **A picture or a film, maximum realism** → Blender. Read [references/blender.md](references/blender.md).
- Not said? Choose from where it will be seen, and say so in one line. Do not ask about anything you can decide well yourself. Ask one short question only when the subject itself is unclear.

Reply in the language of the person. Use plain words: "the light", not "the BRDF".

## 2. Say what will be hard, before starting

Good in pure code: water, rock, metal, glass, wet ground, vehicles, objects, buildings, plants, fog, night.
Hard: faces, hands, fur, crowds, close-up animals, cloth. Say it, then offer a silhouette, a sculpture, a wide shot, or a model the person provides (glTF, GLB). Never promise "exactly like a photo".

## 3. Build it, layer by layer

1. Write three lines: subject, mood, where it will be seen. Pick **one** strong idea for the picture.
2. Use real sizes, in metres. Look for the details that give scale: joints, bolts, gutters, leaves, wear.
3. Make layer 1 and photograph it in clay. Fix proportions and framing **now**: it is the cheapest moment.
4. Add layers 2 to 7. After each one, take a picture, open it, and name the worst defect. Fix that one, then look again.
5. Two or three rounds per layer is normal. If a defect survives three tries, change the approach, not the number.
   [references/fixes.md](references/fixes.md) lists common defects and what cured them.
6. Compare the picture with the memory of a real photo of that subject. List what a photo would have that yours does not. Do the top three.

Taking the picture is not optional. Judging a scene from its code does not work.

## 4. Prove it

- Web: `node <skill>/scripts/check.mjs <url> --t 0,3 --fps` must end with `OK`. It catches shader errors, blank frames and slow scenes. Then open the pictures yourself.
- Blender: `python render.py --clay 1,60`, then `--test 1,60`, open `test/sheet.png`, and only then the full render.
- Report the measured frame rate or time per frame **and the machine it was measured on**. If something was not tested (a phone, another browser), say so.

## 5. Deliver

- Web: how to run it, the controls, the frame rate, the weak points that remain.
- Blender: always give these commands with full paths: start or resume, `--follow`, `--pause`, `--view`, `--download`, `--blender`. Never kill a render: use `--pause`.
- Offer one next improvement, not five.

## House rules

- Code first. If an outside model, texture or sky is really needed, use CC0, ask before downloading, and note author and licence in `CREDITS.md`.
- Seeded random only, never `Math.random()` to build a scene. The same code must give the same picture.
- No logo, signature or watermark in the scene unless asked. No real brands.
- Every live scene handles: `prefers-reduced-motion`, small screens, a hidden tab, and no WebGL (show a still picture).
- Text over 3D: leave room for it in the framing (`stage.shift`), and keep it readable.
- Do not copy an existing scene, character or film. Take the physics from reality.
