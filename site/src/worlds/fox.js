// The fox: one block of clay, sculpted with distance functions. It sits, head turned, eyes closed.
import { sculpt, sdf as S } from '../../../skills/afterclay/assets/kit/afterclay.js';
const { egg, limb, join, carve, ball } = S, TAIL = [[-.02, .15, -.40, .070], [.17, .12, -.47, .100], [.37, .125, -.34, .128], [.455, .135, -.10, .138], [.43, .125, .13, .122], [.33, .10, .31, .086], [.22, .07, .42, .038], [.17, .06, .46, .012]];
const turn = (p, a, t, c) => { const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], ca = Math.cos(a), sa = Math.sin(a), x1 = x * ca - z * sa, z1 = x * sa + z * ca, ct = Math.cos(t), st = Math.sin(t); return [x1 * ct - y * st + c[0], x1 * st + y * ct + c[1], z1 + c[2]]; };
export function foxDistance(p) {
  const m = [Math.abs(p[0]), p[1], p[2]];
  let d = limb(p, [0, .31, -.20], [0, .70, .05], .225, .150); d = join(d, egg(m, [.150, .235, -.13], [.150, .225, .270]), .07); d = join(d, egg(p, [0, .60, .095], [.150, .215, .135]), .06); d = join(d, limb(p, [0, .70, .06], [0, .90, .10], .140, .112), .07);
  d = join(d, limb(m, [.072, .56, .135], [.078, .07, .205], .070, .040), .045); d = join(d, egg(m, [.080, .036, .250], [.050, .038, .080]), .03); d = join(d, egg(m, [.215, .036, .085], [.056, .040, .135]), .04);
  for (const s of [-.018, .018]) d = carve(d, limb(m, [.080 + s, .040, .345], [.080 + s, .062, .285], .004), .006);
  // head, turned towards the light
  const w = [p[0] / 1.17, (p[1] - .845) / 1.17 + .93, (p[2] - .09) / 1.17 + .09], h = turn(w, .30, -.05, [0, .93, .09]), q = [Math.abs(h[0]), h[1], h[2]]; let k = egg(h, [0, 1.025, .135], [.138, .122, .145]); k = join(k, egg(q, [.092, .975, .140], [.086, .080, .085]), .05); k = join(k, limb(q, [.10, .965, .12], [.170, .925, .075], .055, .010), .05); k = join(k, limb(h, [0, .992, .235], [0, .955, .425], .070, .029), .06); k = join(k, egg(h, [0, 1.062, .215], [.060, .040, .070]), .05); k = join(k, ball(h, [0, .968, .450], .024), .008);
  { let e = limb(q, [.086, 1.075, .095], [.128, 1.300, .066], .080, .010); const f = (q[2] - .085 + (q[1] - 1.1) * .13); e = Math.max(e, Math.abs(f) - .040); e = carve(e, limb(q, [.096, 1.120, .150], [.132, 1.270, .100], .044, .008), .016); k = join(k, e, .030); }
  k = carve(k, limb(q, [.040, 1.020, .288], [.066, 1.016, .272], .0095), .008); k = carve(k, limb(q, [.066, 1.016, .272], [.094, 1.040, .236], .0090), .008); k = carve(k, limb(q, [.004, .938, .432], [.048, .950, .330], .0045), .006); d = join(d, k * 1.17, .05);
  // tail, wrapped around to the front paws
  let t = 9; for (let i = 0; i < TAIL.length - 1; i++) { const a = TAIL[i], b = TAIL[i + 1]; t = join(t, limb(p, a, b, a[3], b[3]), .03); } d = join(d, t, .022);
  // cuts of the wire tool: chest ruff, flank, tail
  const cy = p[1], ruff = Math.sin(cy * 74 + Math.abs(p[0]) * 58) * .0045 * Math.max(0, 1 - Math.abs(cy - .63) / .22) * (p[2] > .06 ? 1 : 0), ang = Math.atan2(p[2] + .02, p[0]), tl = t < .03 ? Math.sin(ang * 34 + cy * 40) * .0042 : 0; return d + ruff + tl;
}
export const makeFox = (cell = .0105) => sculpt(foxDistance, [-.42, -.02, -.66], [.68, 1.42, .66], cell);
