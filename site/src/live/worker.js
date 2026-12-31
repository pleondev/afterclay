/* The six playable scenes, away from the page: building, compiling and drawing never hold up the scroll. */
import './shim.js';
import { Stage, clamp } from '../../../skills/afterclay/assets/kit/afterclay.js';
const LOAD = { forest: async () => (await import('../worlds/forest.js')).createForest, storm: async () => (await import('../worlds/storm.js')).createStorm, rain: async () => (await import('../worlds/rain.js')).createRain, watch: async () => (await import('../worlds/watch.js')).createWatch, teapot: async () => (await import('../worlds/teapot.js')).createTeapot, meadow: async () => (await import('../worlds/meadow.js')).createMeadow };
const START = { storm: 9, rain: 9, forest: 5 }, worlds = {}; let stage, want = null, now = null, run = false, level = 7, to = 7, last = 0, acc = 0, n = 0, box = { w: 1, h: 1 };
const paint = () => { const s = stage.shared; s.acClay.value.set('#a9adae'); s.acBack.value.set('#c3c7c8'); };
function coats(v) { stage.setCoats(v); stage.shared.acReveal.value = clamp((v - 1) / 1); }
function frame(t) {
  requestAnimationFrame(frame); const raw = t - last; last = t; if (!run || !now) return; const dt = Math.min(.05, raw / 1000), d = to - level; level = Math.abs(d) < .002 ? to : level + clamp(d, -dt * 14, dt * 5.5); coats(level); stage.render(dt);
  if (raw < 200) { acc += raw; n++; } if (n === 40) { stage.ms = acc / n; acc = n = 0; stage.govern(); }
}
async function show(name, from) {
  want = name; try { if (!worlds[name]) { const make = await LOAD[name](); if (want !== name) return; const w = await make(stage); try { await stage.prepare(w); } catch {} worlds[name] = w; } if (want !== name) return;
    const w = worlds[name]; for (const k in worlds) { if ('interactive' in worlds[k]) worlds[k].interactive = k === name; if ('drive' in worlds[k]) worlds[k].drive = k === name; } stage.use(w); stage.time = START[name] ?? 4; now = name; level = from ?? to; coats(level); stage.render(.016); stage.render(.016); postMessage({ on: name });
  } catch (e) { postMessage({ fail: name, why: String(e?.message || e) }); }
}
onmessage = ({ data: m }) => {
  if (m.init) { const c = m.init; box = c; Object.assign(self, { innerWidth: c.w, innerHeight: c.h, devicePixelRatio: c.dpr, reduced: c.reduced, coarse: c.coarse }); for (const k of ['clientWidth', 'clientHeight']) Object.defineProperty(c.canvas, k, { get: () => (k === 'clientWidth' ? box.w : box.h) }); try { stage = new Stage(c.canvas, { maxDpr: c.coarse ? 1.5 : 1.25, low: c.coarse, reduced: c.reduced }); stage.shift = { x: 0, y: -.07 }; paint(); requestAnimationFrame(frame); } catch (e) { postMessage({ fail: '*', why: String(e?.message || e) }); } return; }
  if (!stage) return; if (m.size) { box = m.size; self.innerWidth = box.w; self.innerHeight = box.h; stage.resize(); if (now && !run) stage.render(.001); } if ('run' in m) run = m.run; if ('level' in m) to = m.level; if (m.show) show(m.show, m.from);
  if (m.ev) self.dispatchEvent(Object.assign(new Event(m.ev), m.props));
};
