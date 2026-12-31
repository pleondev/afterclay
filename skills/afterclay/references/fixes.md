# Defects and what cured them

Find the row, note the layer, fix it there.

| What you see | Layer | What worked |
|---|---|---|
| Looks like a toy | 1 Form | Real sizes in metres, longer lens, more small details, lower camera |
| Soft, melted shapes | 1 Form | Smaller `cell` in `sculpt`, smaller join radius, add real edges and seams |
| Ragged rims, broken thin edges | 1 Form | The wall is thinner than 3 sculpting cells: thicken it, or turn the part with a lathe |
| Lumpy handle or tail | 1 Form | `sdf.curve` and `sdf.path` instead of separate limbs |
| Object floats | 1 / 3 | Sink it slightly, darken the contact, check the shadow bias |
| Plastic | 2 Matter | Vary the roughness, not only the colour. Add wear where hands or water go |
| Tiles or stripes that repeat | 2 Matter | Mix two noise scales that are not multiples of each other |
| Buildings look like a video game | 1 / 2 | Real depth in windows and doors, rooms behind the glass, gutters, wires, uneven floors, dirt under ledges |
| Moss or grass looks like a lawn | 2 Matter | Shorter, more tufts, two species, dead leaves, holes |
| Flat picture | 3 Light | Move the main light behind or to the side, divide the fill by three |
| Everything lit the same | 3 Light | Let large parts fall into shadow, put the subject in the only patch of sun |
| Rough things shine at the edges | 4 Reflection | Scale edge reflections by (1 − roughness)² |
| Glass is an opaque white sheet | 4 Reflection | Draw only its reflections, capped, almost transparent |
| Grey veil over everything | 5 Air | Start the haze a few metres away, halve it, keep the subject clear |
| Grid or grain in sunbeams | 5 Air | More steps, a blurred mask, less regular jitter |
| No sense of distance | 5 Air | Fog colour taken from the sky behind, not grey |
| Rain is confetti | 6 Motion | Thinner, longer, more drops, lit only near lamps, soft ends |
| Everything sways together | 6 Motion | Phase from position, two frequencies, gusts that travel |
| Glow everywhere | 7 Lens | Raise the threshold, halve the strength. Only true light sources should bloom |
| Black dots or dashes | any | NaN in a shader: protect every `pow`, `sqrt`, `log` with `max(x, 0.)`. Clamp varyings too (`clamp(vT, 0., 1.)`): at the edge of a blade or a leaf they go a little past their ends |
| Crackles like an old video | 7 Lens | Moving grain. Leave `look.grain` at 0, and hide banding with a dither that stays still |
| Fine detail sparkles or draws a grid | 2 Matter | It is thinner than a pixel. Fade it out with its size on screen: `1.-smoothstep(.2,.6,fwidth(x))`. Put fine lines in the colour, not in `acH` |
| Soft, out of focus picture | 7 Lens | The resolution was lowered to keep up. Remove triangles far away first, and set `floor` so it never drops below what still looks sharp |
| White sparkles (Blender) | 7 Lens | `sample_clamp_direct = 8`, more samples, no caustics |

Still wrong after three tries? Take the picture back to clay (`?layers=1`, or `--clay`). It is usually layer 1.
