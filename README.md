<p align="center"><img src="docs/images/slices.jpg" alt="The same forest in eight states, from real on the left to drawing on the right" width="100%"></p>

<h1><img src="site/public/icon-64.png" width="44" align="top" alt=""> Afterclay</h1>

**A skill that teaches your AI agent to build 3D scenes that look real.**
It starts with grey clay and adds one layer at a time. Free and open source.

**[See it live](https://pleondev.github.io/afterclay/)** · [Documentation en français](README.fr.md) · [Examples](docs/examples.md) · [Guide](docs/guide.md)

```bash
npx skills add pleondev/afterclay
```

Then ask, in your own words and your own language:

> *A steaming clay teapot on an old table, for the top of my site.*

<table><tr><td width="50%"><img src="docs/images/teapot.jpg" alt="Clay teapot and two cups"></td><td width="50%"><img src="docs/images/storm.jpg" alt="Trawler in a storm"></td></tr><tr><td><img src="docs/images/rain.jpg" alt="Rainy street at night"></td><td><img src="docs/images/film.jpg" alt="Clay fox on a turntable, Blender"></td></tr></table>

Everything above is code: no downloaded model, no texture. The first three run live in a browser, the last one is a Blender film.

## Why it works

An agent asked for "realistic 3D" does everything at once. When the result looks fake, nobody knows why. Afterclay fixes an order, and asks for a picture after each step.

| | Layer | |
|---|---|---|
| 1 | **Form** | right in plain grey first |
| 2 | **Matter** | no flat colour, no single roughness |
| 3 | **Light** | one source wins |
| 4 | **Reflection** | wet, metal and stone differ |
| 5 | **Air** | far is paler than near |
| 6 | **Motion** | weight, delay, no perfect sync |
| 7 | **Lens** | barely noticed |

A defect belongs to the lowest layer where you can see it. That is where the agent fixes it.

## What you need

| | Web, app, game | Image or film |
|---|---|---|
| Blender | **no** | **yes** (free, tested with 5.3, written for 4.2+) |
| Also | Node.js and Chrome, Edge or Chromium | Python 3, ffmpeg, ideally a graphics card |

**Agents.** Any agent that reads the open `SKILL.md` format, writes files and runs commands. Built and tested with **Claude Code**. Codex, Cursor, Gemini CLI, GitHub Copilot and OpenCode use the same format but have not been tested here yet: [tell us how it goes](https://github.com/pleondev/afterclay/issues).

Other ways to install:
- Claude Code plugin: `/plugin marketplace add pleondev/afterclay`, then `/plugin install afterclay@afterclay`
- By hand: copy `skills/afterclay` into your agent's skills folder.

## Films you can pause

```bash
python render.py              # start, or resume
python render.py --follow     # live progress, from any terminal
python render.py --pause      # finish this frame, then stop
python render.py --view       # watch what exists so far
python render.py --download   # copy it to Downloads
python render.py --blender 60 # open frame 60 in Blender
```

A finished frame is never rendered twice.

## What it does not do well

Faces, hands, fur, crowds and moving cloth are hard in pure code. The skill says so before starting. You can also give it your own glTF model and let it handle the other layers.

## Next

**Real** is the first finish. Toon, watercolour, pencil and oil are planned on the same clay. Each ships when it is as good as the forest.

## Run this repository

```bash
npm install
npm run dev      # the site, on http://localhost:5650
npm test
```

`demo.html?world=forest&slices` shows any scene layer by layer. Worlds: `forest, storm, rain, watch, meadow, teapot`.

## Licence

[Apache 2.0](LICENSE): use it at work, in games, in things you sell. The name and the logo are [protected](TRADEMARK.md). Want to help? [CONTRIBUTING.md](CONTRIBUTING.md).
