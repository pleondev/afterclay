"""The Afterclay mark: nested shells of smooth matte clay, opened to show the core. No gloss, no texture: only form and shadow.
blender -b -P site/brand/mark.py -- <absolute out folder> 1024 1024 100 256 24 1-48 -      (LOOK=a|b|c for the studies)"""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../skills/afterclay/assets/blender"))
from lib3d import *
FRAMES = 48; LOOK = os.environ.get("LOOK", "a")
FIRED, MID, PALE, WHITE, DARK = (.345, .092, .046), (.53, .225, .130), (.70, .46, .34), (.80, .78, .75), (.030, .034, .037)
def shell(R, w, half):
    """A hollow ball of radius R and wall w, open around +Z by the half angle, with a round lip."""
    a0, m, r = math.radians(half), R - w / 2, w / 2; pr = [(R * math.sin(t), R * math.cos(t)) for t in np.linspace(math.pi, a0, 90)]
    c, s = math.cos(a0), math.sin(a0); lip = [(m * s + r * (math.cos(u) * s - math.sin(u) * c), m * c + r * (math.cos(u) * c + math.sin(u) * s)) for u in np.linspace(0, math.pi, 16)[1:-1]]
    q = R - w; return pr + lip + [(q * math.sin(t), q * math.cos(t)) for t in np.linspace(a0, math.pi, 90)]
def matte(name, c): return surface(name, lambda n, P: ((*c, 1), .92, 0.0), bump=0.0, **{"Specular IOR Level": .12})
SETS = {"a": ([FIRED, MID, PALE], WHITE, [66, 74, 84]), "b": ([DARK, DARK, DARK], FIRED, [66, 74, 84]), "c": ([WHITE, PALE, MID], FIRED, [66, 74, 84])}
cols, core, half = SETS[LOOK]; pivots = []
for i, (c, h) in enumerate(zip(cols, half)):
    R = (1.0, .745, .515)[i]; o = lathe("shell", shell(R, (.105, .085, .070)[i], h), matte(f"clay{i}", c), seg=256); pivots.append(o)
ball = from_bm("core", lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=128, v_segments=64, radius=.295), matte("core", core), None, True)
light("AREA", (-3.0, -4.6, 4.6), 760, (1, .985, .965), 1.5, (0, 0, 0)); light("AREA", (4.6, -1.0, .4), 90, (.88, .94, 1), 3.0, (0, 0, 0)); light("AREA", (.5, 3.5, 3.5), 160, (1, 1, 1), 2.5, (0, 0, 0)); world((.70, .73, .76), .24)
cam = camera(85); cam.location = (0, -9.2, 0); aim(cam, (0, 0, 0)); cam.data.sensor_width = 24; cam.data.lens = 24 * 9.2 / 2.16
def place(f):
    t = 2 * math.pi * (f - 1) / FRAMES
    for i, o in enumerate(pivots):                                       # every shell opens towards us, and turns around the line of sight
        tilt = math.radians((34, 27, 18)[i]); phi = math.radians((52, 100, 160)[i]) + t * (1, -1, 1)[i]
        d = Vector((math.sin(tilt) * math.cos(phi), -math.cos(tilt), math.sin(tilt) * math.sin(phi))); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y")
settings(exposure=.25, look="AgX - Medium High Contrast", bounces=8); S.render.film_transparent = True; S.render.image_settings.color_mode = "RGBA"; render(place)
