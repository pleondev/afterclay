// One world, full screen.  ?world=storm&coats=0..7&reveal=0..1&t=seconds (t freezes the clock, for tests)
import { Stage } from '../../skills/afterclay/assets/kit/afterclay.js';
const q = new URLSearchParams(location.search), name = q.get('world') || 'storm';
const make = { forest: async () => (await import('./worlds/forest.js')).createForest, storm: async () => (await import('./worlds/storm.js')).createStorm, rain: async () => (await import('./worlds/rain.js')).createRain, watch: async () => (await import('./worlds/watch.js')).createWatch, teapot: async () => (await import('./worlds/teapot.js')).createTeapot, meadow: async () => (await import('./worlds/meadow.js')).createMeadow }[name];
const stage = new Stage(document.getElementById('c')), world = (await make())(stage); await stage.prepare(world); stage.use(world); if ('drive' in world) world.drive = true;   // arrow keys
stage.setCoats(+(q.get('coats') ?? 7)); stage.shared.acReveal.value = +(q.get('reveal') ?? 1);
if (q.has('peel')) stage.peel(+q.get('peel')); if (q.has('slices')) { stage.slices(); stage.shared.acTilt.value = .12; }
window.__afterclay = { stage, world, errors: [], seek(t) { stage.stop(); stage.locked = true; stage.scale = 1; stage.resize(); stage.time = t; for (let i = 0; i < 6; i++) { stage.time = t; stage.render(.0001); } return stage.renderer.info.render; } };
if (q.has('t')) __afterclay.seek(+q.get('t')); else stage.start(); document.documentElement.dataset.ready = '1';
