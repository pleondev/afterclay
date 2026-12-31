# Images and films (Blender)

Needs Blender (tested with 5.3; written for 4.2 or newer), Python 3 and ffmpeg. A graphics card helps a lot: NVIDIA, AMD, Intel and Apple are detected, otherwise the processor is used.
Do not install anything without asking.

## Start
1. Make a project folder. Copy `render.py` and `lib3d.py` from `assets/blender/` into it.
2. Write `project.json`: `name, scene, frames, fps, width, height, scale` (percent really computed), `samples`, and optionally `audio`, `grade` (an ffmpeg filter).
3. Write `scene.py`. Read `assets/blender/example-fox/scene.py` first: it is a complete, short example.
```python
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib3d import *
# build everything here, once
def place(f):       # put everything in position for frame f, never relying on the frame before
    ...
settings(exposure=0); render(place)
```

## Work order
1. `python render.py --clay 1,60` → judge shape, scale, framing. Fix before anything else.
2. `python render.py --test 1,60` → open `test/sheet.png`. One defect at a time, lowest layer first.
3. Read the time per frame (`FRAME n x s` in `test/blender.log`; full size costs about 4 times a test). Tell the person the total before starting.
4. `python render.py` in the background. Give the commands below, with full paths.
5. At the end, look at the video itself: a frame every half second, the loop, the sound.

## Commands to give, every time
| | |
|---|---|
| Start or resume | `python render.py` |
| Live progress | `python render.py --follow` (keys: V view, D download, B Blender, P pause, Q close) |
| Clean pause | `python render.py --pause` |
| Watch what exists | `python render.py --view` |
| Copy to Downloads | `python render.py --download` |
| Open in Blender | `python render.py --blender 60` |

What the pilot guarantees: a pause finishes the current frame; a finished frame is never rendered again; changing the scene moves old frames to `renders/old_*` instead of mixing them; two renders cannot start at once. **So do not edit `scene.py`, `lib3d.py` or the settings during a pause** if the frames must be kept.

## Helpers in lib3d.py
Shapes `mesh, from_bm, box, tube, lathe, sculpt + sdf` · matter `surface(name, build)` where `build(n, P)` returns colour, roughness, height; `glow`; class `N` · light `light, world, aim` · `camera(lens, fstop)` · `settings, render`.

## What makes it look real
- One large soft source from the side or behind, a fill twenty times weaker, nothing else.
- Depth of field with a real aperture (f/2 to f/4) for small objects; almost none for landscapes.
- Lens length: 85 mm for objects, 35 to 50 for places. Wide lenses make things look like toys.
- Crumbs, dust, tools: a clean table is the first thing that looks fake.
- Volumes are slow: `volume_bounces` 2 or 3, larger steps.
