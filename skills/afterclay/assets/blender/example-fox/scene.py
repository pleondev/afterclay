"""The clay fox on a sculptor's turntable, in the light of a window. One full turn, so the film loops."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib3d import *
FRAMES = 192
# ---------- form: the same fox as the web version (y is up there, z is up here) ----------
def fox(X, Y, Z):
    e, L, J, C = sdf.egg, sdf.limb, sdf.join, sdf.carve; x, y, z = X, Z, -Y; P = (x, y, z); M = (np.abs(x), y, z)
    d = L(P, (0, .31, -.20), (0, .70, .05), .225, .150); d = J(d, e(M, (.150, .235, -.13), (.150, .225, .270)), .07); d = J(d, e(P, (0, .60, .095), (.150, .215, .135)), .06); d = J(d, L(P, (0, .70, .06), (0, .90, .10), .140, .112), .07)
    d = J(d, L(M, (.072, .56, .135), (.078, .07, .205), .070, .040), .045); d = J(d, e(M, (.080, .036, .250), (.050, .038, .080)), .03); d = J(d, e(M, (.215, .036, .085), (.056, .040, .135)), .04)
    for s in (-.018, .018): d = C(d, L(M, (.080 + s, .040, .345), (.080 + s, .062, .285), .004), .006)
    wx, wy, wz = x / 1.17, (y - .845) / 1.17, (z - .09) / 1.17; a, t = .30, -.05; hx, hz = wx * math.cos(a) - wz * math.sin(a), wx * math.sin(a) + wz * math.cos(a); H = (hx * math.cos(t) - wy * math.sin(t), hx * math.sin(t) + wy * math.cos(t) + .93, hz + .09); Q = (np.abs(H[0]), H[1], H[2])
    k = e(H, (0, 1.025, .135), (.138, .122, .145)); k = J(k, e(Q, (.092, .975, .140), (.086, .080, .085)), .05); k = J(k, L(Q, (.10, .965, .12), (.170, .925, .075), .055, .010), .05); k = J(k, L(H, (0, .992, .235), (0, .955, .425), .070, .029), .06); k = J(k, e(H, (0, 1.062, .215), (.060, .040, .070)), .05); k = J(k, sdf.ball(H, (0, .968, .450), .024), .008)
    ear = L(Q, (.086, 1.075, .095), (.128, 1.300, .066), .080, .010); ear = np.maximum(ear, np.abs(Q[2] - .085 + (Q[1] - 1.1) * .13) - .040); ear = C(ear, L(Q, (.096, 1.120, .150), (.132, 1.270, .100), .044, .008), .016); k = J(k, ear, .030)
    k = C(k, L(Q, (.040, 1.020, .288), (.066, 1.016, .272), .0095), .008); k = C(k, L(Q, (.066, 1.016, .272), (.094, 1.040, .236), .0090), .008); k = C(k, L(Q, (.004, .938, .432), (.048, .950, .330), .0045), .006); d = J(d, k * 1.17, .05)
    T = [(-.02, .15, -.40, .070), (.17, .12, -.47, .100), (.37, .125, -.34, .128), (.455, .135, -.10, .138), (.43, .125, .13, .122), (.33, .10, .31, .086), (.22, .07, .42, .038), (.17, .06, .46, .012)]; t = np.full_like(x, 9)
    for a, b in zip(T, T[1:]): t = J(t, L(P, a[:3], b[:3], a[3], b[3]), .03)
    d = J(d, t, .022); ruff = np.sin(y * 74 + np.abs(x) * 58) * .0045 * np.maximum(0, 1 - np.abs(y - .63) / .22) * (z > .06); return d + ruff + np.where(t < .03, np.sin(np.arctan2(z + .02, x) * 34 + y * 40) * .0042, 0)
# ---------- matter ----------
def m_clay(n, P):
    big, thumb, grain = n.noise(P, 3.2, 5), n.noise(P, 15, 3), n.noise(P, 240, 2); wipe = n.noise(n.stretch(P, 26, 26, 6), 1, 4); wet = n.ramp(n.noise(P, 2.1, 3), .52, .66)
    c = n.mix(n.ramp(big, .35, .68), (.230, .088, .045, 1), (.420, .185, .100, 1)); c = n.mix(n.math("MULTIPLY", n.ramp(n.noise(n.stretch(P, 1, 1, .5), 7, 6), .58, .70), .45), c, (.56, .36, .25, 1)); c = n.mix(n.math("MULTIPLY", wet, .40), c, (.130, .045, .022, 1))
    return c, n.math("SUBTRACT", n.math("ADD", .52, n.math("MULTIPLY", grain, .22)), n.math("MULTIPLY", wet, .20)), n.math("ADD", n.math("ADD", n.math("MULTIPLY", thumb, .75), n.math("MULTIPLY", wipe, .35)), n.math("MULTIPLY", grain, .07))
def m_wood(dark):
    def f(n, P):
        q = n.stretch(P, 1.2, 16, 16); a, b = n.noise(q, 1.4, 8, .65), n.noise(n.stretch(P, 6, 160, 160), 1, 3); c = n.mix(n.ramp(a, .3, .7), tuple(x * dark for x in (.10, .052, .026)) + (1,), tuple(x * dark for x in (.34, .205, .115)) + (1,)); st = n.ramp(n.noise(P, 2.6, 6, .7), .55, .63)
        c = n.mix(n.math("MULTIPLY", st, .55), c, (.42, .25, .17, 1)); return c, n.math("ADD", n.math("MULTIPLY", b, .22), n.math("ADD", .40, n.math("MULTIPLY", st, .25))), n.math("ADD", n.math("MULTIPLY", a, .4), n.math("MULTIPLY", b, .3))
    return f
def m_iron(n, P): a, b = n.noise(P, 6, 7), n.noise(n.stretch(P, 1, 1, 60), 3, 3); return n.mix(n.ramp(a, .45, .65), (.055, .058, .060, 1), (.16, .085, .050, 1)), n.math("ADD", .30, n.math("MULTIPLY", a, .4)), b
def m_wall(n, P): a, b = n.noise(P, 1.3, 7), n.noise(P, 22, 5); return n.mix(a, (.055, .062, .060, 1), (.150, .155, .145, 1)), .92, n.math("ADD", a, n.math("MULTIPLY", b, .4))
CLAYM = surface("terracotta", m_clay, bump=.55, depth=.010); BENCH = surface("bench", m_wood(.8), bump=.35, depth=.004); DISC = surface("disc", m_wood(1.25), bump=.3, depth=.003); IRON = surface("iron", m_iron, Metallic=.8, bump=.2, depth=.002); WALL = surface("wall", m_wall, bump=.4, depth=.02)
# ---------- the workshop, in metres (the fox is 40 cm tall) ----------
table = bpy.data.objects.new("turntable", None); ROOT.objects.link(table)
f = sculpt("fox", fox, (-.46, -.62, -.03), (.66, .62, 1.52), .0085, CLAYM, table); f.scale = (.29,) * 3; f.location = (-.02, 0, .040); f.data.transform(Matrix.Translation((0, 0, 0)))
lathe("disc", [(0, .012), (.205, .012), (.212, .016), (.212, .034), (.206, .040), (0, .040)], DISC, table); lathe("neck", [(.045, -.06), (.05, 0), (.10, .010), (.10, .013)], IRON, table); lathe("foot", [(0, -.085), (.15, -.085), (.155, -.078), (.13, -.066), (.05, -.055), (.045, -.03)], IRON)
for i in range(5): box("plank", (3.2, .236, .05), (0, -.42 + i * .24, -.111), BENCH, bevel=.004, rot=(0, random.uniform(-.002, .002), 0))
for i in range(46):                                                   # crumbs and shavings
    a, r = random.uniform(0, 6.28), random.uniform(.19, .52); s = random.uniform(.0025, .011) * (1 if r > .24 else .6); o = from_bm("crumb", lambda bm: bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1), CLAYM, None, True, 0, (r * math.cos(a), r * math.sin(a) * .8, -.086 + s * .4), (random.random() * 3,) * 3); o.scale = (s, s * random.uniform(.6, 1.5), s * .6)
    for v in o.data.vertices: v.co *= 1 + .5 * (noise.noise(v.co * 1.6 + Vector((i, 0, 0))))
tube("tool", (.27, -.23, -.080), (.47, -.13, -.080), .0062, DISC); tube("ferrule", (.47, -.13, -.080), (.495, -.1175, -.080), .0066, IRON, r2=.004); tube("needle", (.495, -.1175, -.080), (.545, -.0925, -.080), .0016, IRON)
def block(bm): bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=26, use_grid_fill=True)
b = from_bm("block", block, CLAYM, None, True, 0, (-.40, .20, -.026), (0, 0, .35)); b.scale = (.20, .13, .12)
for v in b.data.vertices: v.co *= 1 - .10 * max(0, v.co.length - .55) * 3; v.co += Vector((noise.noise(v.co * 3), noise.noise(v.co * 3 + Vector((9, 0, 0))), noise.noise(v.co * 3 + Vector((0, 9, 0))))) * .035
box("wall", (6, .1, 3.4), (0, 1.75, .9), WALL)
SHELF = 1.52
for z in (.28, .74): box("shelf", (3.4, .24, .03), (.2, SHELF, z), BENCH)
for i in range(13):                                                   # pots that are only seen out of focus
    x, z, h, r = -1.3 + (i % 7) * .42 + random.uniform(-.06, .06), (.295 if i < 7 else .755), random.uniform(.13, .30), random.uniform(.05, .10); o = lathe("pot", [(0, 0), (r * .6, 0), (r, h * .35), (r * .95, h * .6), (r * .5, h * .88), (r * .6, h), (r * .5, h)], CLAYM if i % 3 else WALL, seg=48); o.location = (x, SHELF, z)
# ---------- light: one tall window on the left, a dim bounce, a warm lamp far behind ----------
light("AREA", (-1.25, -.10, .80), 78, (.86, .93, 1), 1.0, (0, 0, .15), shape="RECTANGLE", size_y=1.5); light("AREA", (1.5, -.9, .6), 4, (1, .86, .72), 1.4, (0, 0, .15)); light("AREA", (.95, 1.0, .85), 7, (1, .72, .44), .25, (.1, .3, .2)); world((.55, .62, .70), .035)
cam = camera(47, 2.2)
def place(f):
    a = 2 * math.pi * (f - 1) / FRAMES; table.rotation_euler = (0, 0, a - .62); s = math.sin(a); cam.location = (.10 + .035 * s, -1.42, .235 + .012 * math.cos(a)); aim(cam, (.015, 0, .176)); cam.data.dof.focus_distance = 1.33
settings(exposure=.18, bounces=6); render(place)
