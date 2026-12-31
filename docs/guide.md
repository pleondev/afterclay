# Guide

## Your first scene
1. Install: `npx skills add pleondev/afterclay`.
2. Open your agent in your project, or in an empty folder.
3. Say **what** you want to see, **where** it will be used, and the **mood**. One sentence is enough.
4. The agent shows a grey picture first. Look at the shape and the framing, and say what is wrong. Changing it now costs nothing.
5. It adds the layers and gives you the page or the film.

## Asking well
| Instead of | Say |
|---|---|
| "make it realistic" | "early morning, wet stone, nobody around" |
| "it looks bad" | "the ground looks like plastic" |
| "more effects" | "I want to feel the cold" |
| "a 3D website" | "a harbour behind my title, text on the left" |

You never need technical words. If you know them, use them.

## Correcting
Point at **one** thing. "The rock floats", "too much glow", "the tree looks flat". The agent finds the layer and fixes it there.
Ask to see it with fewer layers: "show me the clay", "remove the light".

## Three uses
- **Site**: say where the text goes. Ask for a still picture for slow phones, and for a scroll if you want one.
- **App or shop**: say what people can do: turn it, open it, change its colour.
- **Game**: describe one action first ("I steer a boat between rocks"). Add the rest once that feels right.

## Films
Ask for the length and the shape (wide, square, vertical). The agent shows two or three test pictures, tells you how long the whole film will take on your machine, then gives you the commands to follow, pause and resume.

## If something fails
| Problem | What to do |
|---|---|
| Black or empty page | Ask the agent to run its check. It reads the error for you |
| Slow | Say on which device. Fewer objects come before fewer pixels |
| "Blender was not found" | Install it from blender.org, or set `BLENDER` to its full path |
| "ffmpeg was not found" | Your frames are safe. Install ffmpeg, then `python render.py --edit` |
| It ignores the skill | Say "use afterclay" |
