import { Stage } from './afterclay.js';
import { createWorld } from './world.js';
const stage = new Stage(document.getElementById('c'));
stage.use(createWorld(stage)).testable().start();   // ?layers=0..7 shows fewer layers, ?slices shows them all side by side
