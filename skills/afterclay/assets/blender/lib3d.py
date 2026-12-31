"""Afterclay helpers for Blender scenes (Cycles).   Apache-2.0
In a scene:  from lib3d import *   build everything, then  settings(...)  and  render(place)
where place(f) puts everything in position for frame f WITHOUT relying on the frame before. That is what makes resuming exact."""
import bpy, bmesh, sys, os, math, random, time, json
import numpy as np
from mathutils import Vector, Matrix, Euler, noise
ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT, WIDTH, HEIGHT, SCALE, SAMPLES, FPS, WHICH, PILOT = ARGS[0], *map(int, ARGS[1:6]), ARGS[6], ARGS[7]
CLAY = bool(os.environ.get("AFTERCLAY_CLAY"))
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; ROOT = S.collection; random.seed(4); rng = np.random.default_rng(4)

# ---------- shapes ----------
def mesh(name, verts, faces, mat=None, smooth=True, parent=None):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update(); smooth and me.shade_smooth()
    o = bpy.data.objects.new(name, me); ROOT.objects.link(o); mat and me.materials.append(mat); o.parent = parent; return o
def from_bm(name, build, mat, parent=None, smooth=False, bevel=0, loc=(0, 0, 0), rot=(0, 0, 0)):
    bm = bmesh.new(); build(bm); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); smooth and me.shade_smooth(); me.materials.append(mat)
    o = bpy.data.objects.new(name, me); ROOT.objects.link(o); o.location, o.rotation_euler, o.parent = loc, rot, parent
    if bevel: m = o.modifiers.new("bevel", "BEVEL"); m.width = bevel; m.segments = 3
    return o
def box(name, size, loc, mat, parent=None, bevel=.01, rot=(0, 0, 0)):
    def f(bm): bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    return from_bm(name, f, mat, parent, False, bevel, loc, rot)
def tube(name, p, q, r, mat, parent=None, r2=None, seg=16):
    p, q = Vector(p), Vector(q); d = q - p
    o = from_bm(name, lambda bm: bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length), mat, parent, True)
    o.location = (p + q) / 2; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y"); return o
def lathe(name, profile, mat, parent=None, seg=160):
    """Turn a profile [(radius, height), ...] around Z."""
    n = len(profile); V = [(r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z) for i in range(seg) for r, z in profile]
    return mesh(name, V, [(i * n + j, ((i + 1) % seg) * n + j, ((i + 1) % seg) * n + j + 1, i * n + j + 1) for i in range(seg) for j in range(n - 1)], mat, True, parent)
class sdf:
    """Distance functions on arrays: X, Y, Z are numpy grids. Negative is inside."""
    @staticmethod
    def ball(P, c, r): return np.sqrt(sum((p - q) ** 2 for p, q in zip(P, c))) - r
    @staticmethod
    def egg(P, c, r): d = [(p - q) / s for p, q, s in zip(P, c, r)]; k = np.sqrt(sum(x * x for x in d)); g = np.sqrt(sum((x / s) ** 2 for x, s in zip(d, r))) + 1e-6; return k * (k - 1) / g
    @staticmethod
    def limb(P, a, b, ra, rb=None):
        rb = ra if rb is None else rb; B = [y - x for x, y in zip(a, b)]; Q = [p - x for p, x in zip(P, a)]; t = np.clip(sum(q * x for q, x in zip(Q, B)) / sum(x * x for x in B), 0, 1)
        return np.sqrt(sum((q - x * t) ** 2 for q, x in zip(Q, B))) - (ra + (rb - ra) * t)
    @staticmethod
    def join(a, b, k=.05): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
    @staticmethod
    def carve(a, b, k=.02): h = np.maximum(k - np.abs(a + b), 0) / k; return np.maximum(a, -b) + h * h * k * .25
def sculpt(name, f, lo, hi, cell, mat, parent=None):
    """Model like a sculptor: f(X, Y, Z) returns a distance grid, you get one smooth skin."""
    import openvdb as vdb
    ax = [np.arange(a, b, cell, dtype="f4") for a, b in zip(lo, hi)]; D = f(*np.meshgrid(*ax, indexing="ij")).astype("f4"); band = cell * 4
    g = vdb.FloatGrid(band); g.copyFromArray(np.clip(D, -band, band)); g.transform = vdb.createLinearTransform(cell); V, Q = g.convertToQuads(0)
    return mesh(name, (V + np.array(lo)).tolist(), Q[:, ::-1].tolist(), mat, True, parent)

# ---------- matter ----------
class N:
    """Small node builder: every method returns an output you can plug into the next one."""
    def __init__(s, tree): s.t = tree
    def new(s, kind, inp=None, **kw):
        n = s.t.nodes.new(kind)
        for k, v in kw.items(): setattr(n, k, v)
        for k, v in (inp or {}).items(): s.t.links.new(v, n.inputs[k]) if isinstance(v, bpy.types.NodeSocket) else setattr(n.inputs[k], "default_value", v)
        return n
    def math(s, op, a, b=0.0, c=None, clamp=False): return s.new("ShaderNodeMath", {0: a, 1: b, **({2: c} if c is not None else {})}, operation=op, use_clamp=clamp).outputs[0]
    def ramp(s, v, lo, hi): return s.new("ShaderNodeMapRange", {0: v, 1: lo, 2: hi, 3: 0.0, 4: 1.0}, interpolation_type="SMOOTHSTEP").outputs[0]
    def noise(s, vec, scale, detail=6, rough=.55): return s.new("ShaderNodeTexNoise", {"Vector": vec, "Scale": scale, "Detail": detail, "Roughness": rough}).outputs[0]
    def stretch(s, vec, x, y, z): return s.new("ShaderNodeMapping", {"Vector": vec, "Scale": (x, y, z)}).outputs[0]
    def mix(s, f, a, b):
        n = s.new("ShaderNodeMix", data_type="RGBA")
        for i, v in ((0, f), (6, a), (7, b)): s.t.links.new(v, n.inputs[i]) if isinstance(v, bpy.types.NodeSocket) else setattr(n.inputs[i], "default_value", v)
        return n.outputs[2]
def material(name): m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes.clear(); n = N(m.node_tree); return m, n, n.new("ShaderNodeOutputMaterial")
def surface(name, build, **fixed):
    """build(n, P) returns (colour, roughness, height). Never one flat colour."""
    m, n, o = material(name); P = n.new("ShaderNodeTexCoord").outputs["Object"]; c, r, h = build(n, P); b = n.new("ShaderNodeBump", {"Height": h, "Strength": fixed.pop("bump", .4), "Distance": fixed.pop("depth", .01)})
    s = n.new("ShaderNodeBsdfPrincipled", {"Base Color": c, "Roughness": r, "Normal": b.outputs[0], **fixed}); n.t.links.new(s.outputs[0], o.inputs[0]); return m
def glow(name, c, strength): m, n, o = material(name); n.t.links.new(n.new("ShaderNodeEmission", {"Color": (*c, 1), "Strength": strength}).outputs[0], o.inputs[0]); return m

# ---------- light, camera, render ----------
def light(kind, loc, power, color=(1, 1, 1), size=.1, look=None, parent=None, **kw):
    l = bpy.data.lights.new(kind.lower(), kind); l.energy, l.color = power, color
    if kind == "AREA": l.size = size
    elif kind != "SUN": l.shadow_soft_size = size
    for k, v in kw.items(): setattr(l, k, v)
    o = bpy.data.objects.new(kind.lower(), l); ROOT.objects.link(o); o.location, o.parent = loc, parent
    if look is not None: aim(o, look)
    return o
def aim(o, at): o.rotation_euler = (Vector(at) - Vector(o.location)).to_track_quat("-Z", "Y").to_euler()
def camera(lens=50, fstop=None): c = bpy.data.cameras.new("camera"); c.lens = lens; o = bpy.data.objects.new("camera", c); ROOT.objects.link(o); S.camera = o; c.dof.use_dof = bool(fstop); c.dof.aperture_fstop = fstop or 8; return o
def world(color, strength=1.0): w = bpy.data.worlds.new("world"); S.world = w; w.use_nodes = True; b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (*color, 1); b.inputs[1].default_value = strength
def device():
    """Fastest engine this machine has. Falls back to the processor."""
    p = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try: p.compute_device_type = kind; p.get_devices()
        except TypeError: continue
        if any(d.type == kind for d in p.devices):
            for d in p.devices: d.use = d.type == kind
            return kind
    return "CPU"
def settings(exposure=0.0, look="AgX - Medium High Contrast", bounces=6, volume_bounces=0, transparent=12):
    S.render.engine = "CYCLES"; kind = device(); c = S.cycles; c.device = "CPU" if kind == "CPU" else "GPU"; print("DEVICE", kind, flush=True); c.samples = SAMPLES; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = "OPTIX" if kind == "OPTIX" else "OPENIMAGEDENOISE"
    c.max_bounces = max(bounces, volume_bounces); c.volume_bounces = volume_bounces; c.transparent_max_bounces = transparent; c.sample_clamp_indirect = 4; c.sample_clamp_direct = 8; c.caustics_reflective = c.caustics_refractive = False
    S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = WIDTH, HEIGHT, SCALE; S.view_settings.view_transform = "AgX"; S.view_settings.look = look; S.view_settings.exposure = exposure; S.render.image_settings.file_format = "PNG"; S.render.use_persistent_data = True
    if CLAY: S.view_layers[0].material_override = surface("clay", lambda n, P: ((.42, .43, .43, 1), .8, 0.0))
def _must_stop():
    if PILOT == "-": return False
    if os.path.exists(os.path.join(os.path.dirname(PILOT), "PAUSE")): return True
    for _ in range(4):                      # the pilot is gone (window closed): stop cleanly too
        try:
            if time.time() - json.load(open(PILOT, encoding="utf8"))["t"] < 60: return False
        except (OSError, ValueError): pass
        time.sleep(3)
    return True
def _save(place, f):
    place(f); S.frame_start = S.frame_end = S.frame_current = f
    for e in bpy.data.screens:
        for a in e.areas:
            for v in a.spaces:
                if v.type == "VIEW_3D": v.region_3d.view_perspective = "CAMERA"; v.shading.type = "MATERIAL"
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f"scene_{f:04d}.blend"), check_existing=False); print("BLEND", f, flush=True)
def render(place):
    """Renders what was asked. A frame is written next to its place, then renamed: never half a picture."""
    if WHICH.startswith("blend:"): return _save(place, int(WHICH[6:]))
    a = WHICH.split("-"); L = range(int(a[0]), int(a[1]) + 1) if len(a) == 2 else [int(x) for x in WHICH.split(",")]
    for f in L:
        q = os.path.join(OUT, f"{f:04d}.png")
        if PILOT != "-" and os.path.exists(q): continue
        if _must_stop(): print("PAUSED before", f, flush=True); return
        t = time.time(); place(f); tmp = os.path.join(OUT, f"{f:04d}_writing.png"); S.render.filepath = tmp; bpy.ops.render.render(write_still=True); os.replace(tmp, q); print(f"FRAME {f} {time.time() - t:.1f}s", flush=True)
