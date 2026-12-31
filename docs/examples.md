# Examples

What a person types, what comes back. Every scene is in this repository and runs live. Add `&slices` to see all the layers side by side.
Median frame rates: 1600 × 900, integrated AMD Radeon 780M, Chrome, Windows 11, 165 Hz screen.

| You say | You get | Speed | Code |
|---|---|---|---|
| *A steaming clay teapot on an old table, for the top of my site.* | [Teapot](https://pleondev.github.io/afterclay/demo.html?world=teapot): glazed pot, two cups, wood, steam | 164 fps | [teapot.js](../site/src/worlds/teapot.js) |
| *A clay fox in a real forest, morning sun through the trees.* | [Forest](https://pleondev.github.io/afterclay/demo.html?world=forest): sculpted fox, moss, ferns, sunbeams | 55 fps | [forest.js](../site/src/worlds/forest.js) |
| *A fishing boat in a storm near a lighthouse.* | [Storm](https://pleondev.github.io/afterclay/demo.html?world=storm): waves that carry the hull, spray, rain | 164 fps | [storm.js](../site/src/worlds/storm.js) |
| *A little driving game in the rain at night.* | [Night drive](https://pleondev.github.io/afterclay/demo.html?world=rain): arrow keys, wet street, rooms behind the windows | 55 fps | [rain.js](../site/src/worlds/rain.js) |
| *My watch, turning, for a shop page.* | [Watch](https://pleondev.github.io/afterclay/demo.html?world=watch): drag to turn, shows the real time | 164 fps | [watch.js](../site/src/worlds/watch.js) |
| *A meadow at sunset, wind in the grass.* | [Meadow](https://pleondev.github.io/afterclay/demo.html?world=meadow): the pointer parts the grass | 82 fps | [meadow.js](../site/src/worlds/meadow.js) |
| *Eight seconds of film of that fox in a workshop.* | A Blender film, 192 frames, 2.5 s per frame on an RTX 5060 Laptop | | [example-fox](../skills/afterclay/assets/blender/example-fox) |

## One request, step by step

The teapot was made by following the skill from an empty folder. The agent that did it had also written the skill, so expect a few more rounds on your side.

1. **Request**: *a steaming clay teapot on an old table, for the top of my site.*
2. **Choice**: a site, so three.js. Blender is not needed. The agent says so in one line.
3. **First round**: all layers, plus the picture in clay. Already pleasant, with four visible defects.

   ![First round](images/teapot-1.jpg)

   | Defect | Layer | Cure |
   |---|---|---|
   | Ragged rims on the cups | Form | walls thinner than the sculpting grid: turned on a lathe |
   | Lumpy handle | Form | one smooth curve instead of pieces |
   | Black dashes above the cups | a NaN in the steam | `max(x, 0.)` before the power |
   | Shiny dotted lines between planks | Matter | shallower joints |

4. **Second round**: the four cures, then the check: `OK`.

   ![Second round](images/teapot.jpg)

5. **Delivered**: the page, how to run it, its speed, and what is still weak: the tea leaves are too regular, and the background is a plain wall.

Those four defects also went into the skill itself, so the next scene starts without them.
