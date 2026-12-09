"""Yellow (اللون الأصفر) on the quad kit: builds the five sets + the Bean Cast, drives every frame from plan.py, renders.

blender -b -y --factory-startup -P render_yellow.py -- --out DIR [--pct 100] [--samples 32] [--frames 0-1867 | 10,200,950]
Frames are 0-based (frame f shows voice time f / 30 s) and are written as DIR/frames/f_%04d.png with f the GLOBAL index,
so slices from any runner drop straight into one folder. Also writes DIR/faces_<a>.json (face positions in frame) and
DIR/timing_<a>.json.

Kit pieces used (quad-kit/rick-style-short/kit): sets.render_settings (seed 0, no animated seed, adaptive off, OIDN,
bounces, no Cycles motion blur), kit_config (ACES 1.3, CPU, 1080x1920, 30 fps), sets.sky / sun / bounce_fill /
one_shadow_check (one key light + soft bounce per set), sets.ground_mat / ground / trees / grass_scatter / asset and
props_lib.tex_mat (Poly Haven CC0 textures re-tinted, Poly Haven models), plan.py camera = EaseCam move-land-hold.
Characters: bean.py (Bean Cast port of wing-v2 beanCast.ts) - never the kit's 2D cards.
"""
import bpy, bmesh, sys, os, math, json, time, glob, random
import numpy as np
from mathutils import Vector, Matrix, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.environ.get("KIT_ROOT", "/opt/cartoon-kit")
ST = os.path.join(KIT, "rick-match", "stories", "01-salted-cows")
for p in (HERE, KIT, os.path.join(KIT, "rick-match"), ST, os.path.join(ST, "cow3d")):
    if p not in sys.path: sys.path.insert(0, p)
import kit_config as KC
import sets as S
import props_lib as PL
import plan as P
import bean as B
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(k, d): return argv[argv.index(k) + 1] if k in argv else d
OUT = os.path.abspath(arg("--out", "out")); PCT = int(arg("--pct", "100")); SPP = int(arg("--samples", "32"))
FR = arg("--frames", "0-%d" % (P.NFRAMES - 1))
if "-" in FR and "," not in FR:
    a_, b_ = FR.split("-"); FRAMES = list(range(int(a_), min(int(b_), P.NFRAMES - 1) + 1))
else:
    FRAMES = [int(x) for x in FR.split(",") if x != ""]
os.makedirs(os.path.join(OUT, "frames"), exist_ok=True)
T0 = time.time()
lin = S.lin

# ================================================================ scene + kit render settings
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene
S.render_settings(samples=SPP, w=KC.RES[0], h=KC.RES[1])
VIEW = KC.apply_view(sc); DEV = KC.apply_device(sc)
sc.render.resolution_percentage = PCT; sc.render.fps = KC.FPS; sc.render.use_persistent_data = True
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_depth = "8"; sc.render.image_settings.color_mode = "RGB"
sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 2; sc.cycles.transmission_bounces = 4; sc.cycles.transparent_max_bounces = 12
print("YQ view=%s device=%s pct=%d spp=%d frames=%d (%s..%s)" % (VIEW, DEV, PCT, SPP, len(FRAMES), FRAMES[0], FRAMES[-1]), flush=True)

hdr = sorted(glob.glob(os.path.join(KC.ASSETS, "dl_hdri", "kloofendal_48d_partly_cloudy_puresky_*.hdr")))[0]
WORLD = S.sky(os.path.basename(hdr), strength=1.0, sky_only=(1.0, 1.0), sat=1.3, sun_az=210.0)
BGS = [n for n in WORLD.node_tree.nodes if n.type == "BACKGROUND"]

# ================================================================ helpers

def MI(node, ident): return next(s for s in node.inputs if s.identifier == ident)
def MO(node, ident): return next(s for s in node.outputs if s.identifier == ident)

COLLS = {}


def coll(name):
    if name not in COLLS:
        c = bpy.data.collections.new(name); sc.collection.children.link(c); COLLS[name] = c
    return COLLS[name]


def adopt(before, cname):
    """move every object created since `before` into the set's collection (so a set hides as one)"""
    c = coll(cname)
    for o in bpy.data.objects:
        if o.name in before: continue
        ucs = list(o.users_collection)
        if not ucs or any(u.name.startswith("_prop_asset_templates") or u.use_fake_user for u in ucs): continue   # kit asset templates stay hidden
        for uc in list(o.users_collection):
            if uc is not c: uc.objects.unlink(o)
        if c not in o.users_collection: c.objects.link(o)


def mk(name, bm, mat, loc=(0, 0, 0), smooth=False, bevel=0.0, seg=3):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth:
        me.shade_smooth()
        try: me.set_sharp_from_angle(angle=math.radians(40))
        except Exception: pass
    me.materials.append(mat); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.location = loc
    if bevel:
        md = o.modifiers.new("bev", "BEVEL"); md.width = bevel; md.segments = seg; md.limit_method = "ANGLE"
    return o


def box(name, dims, loc, mat, bevel=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(dims), verts=bm.verts)
    return mk(name, bm, mat, loc, bevel=bevel)


def cyl(name, r, h, loc, mat, seg=48, r2=None, smooth=True):
    """cylinder / cone standing on loc (base at loc z)"""
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    bmesh.ops.translate(bm, vec=Vector((0, 0, h / 2)), verts=bm.verts)
    return mk(name, bm, mat, loc, smooth=smooth)


def ball(name, r, loc, mat, seg=48):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    return mk(name, bm, mat, loc, smooth=True)


def T(name, tex, col, size=1.5, **kw):
    kw.setdefault("contrast", 0.7); kw.setdefault("rough", 0.8); kw.setdefault("bump", 0.25)
    return PL.tex_mat(name, tex, col, proj="BOX", size=size, **kw)


def flat(name, col, rough=0.5, emit=0.0, metal=0.0, coat=0.0):
    return S.flat_mat(name, col, rough, emit, metal, coat)


def emit_mat(name, col, strength=1.0, base="#111111"):
    """principled with a driven emission strength (value node 'on' scales it)"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(base); b.inputs["Roughness"].default_value = 0.35; b.inputs["Coat Weight"].default_value = 0.3
    b.inputs["Emission Color"].default_value = lin(col); v = nt.nodes.new("ShaderNodeValue"); v.name = "on"; v.outputs[0].default_value = 0.0
    mu = nt.nodes.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = strength
    nt.links.new(v.outputs[0], mu.inputs[0]); nt.links.new(mu.outputs[0], b.inputs["Emission Strength"])
    return m


def set_on(m, v):
    n = m.node_tree.nodes.get("on")
    if n and abs(n.outputs[0].default_value - v) > 1e-6: n.outputs[0].default_value = v


def pt_light(name, loc, color, radius=0.1):
    ld = bpy.data.lights.new(name, "POINT"); ld.energy = 0.0; ld.color = lin(color)[:3]; ld.shadow_soft_size = radius
    o = bpy.data.objects.new(name, ld); sc.collection.objects.link(o); o.location = loc; return o


def img_from(name, arr):
    """numpy (h, w, 3|4) in 0..1 sRGB, top row first -> saved PNG -> Blender image"""
    h, w = arr.shape[:2]
    if arr.shape[2] == 3: arr = np.concatenate([arr, np.ones((h, w, 1))], 2)
    im = bpy.data.images.new("tex_" + name, w, h, alpha=True)          # byte image: pixel floats are sRGB values
    im.pixels.foreach_set(np.ascontiguousarray(np.clip(arr[::-1], 0, 1), dtype=np.float32).ravel())
    im.filepath_raw = os.path.join(OUT, "tex_" + name + ".png"); im.file_format = "PNG"; im.save()
    return im


def asset(aid, loc, rot=0.0, height=None):
    try:
        return S.asset(aid, loc, rot, height)
    except Exception as e:
        print("YQ asset missing", aid, e, flush=True); return None


def hdl(o, **kw): return o


# ================================================================ painted pictures (numpy, no external art)
def banana_img(w=450, h=880):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); u = xx / w; v = yy / h
    bg = np.zeros((h, w, 3), np.float32)
    top = np.array([0.10, 0.22, 0.55]); bot = np.array([0.16, 0.42, 0.85])
    bg[:] = top + (bot - top) * v[..., None]
    vig = 1 - 0.35 * ((u - 0.5) ** 2 + (v - 0.5) ** 2) * 2.2; bg *= vig[..., None]
    # the banana: a thick crescent (difference of two circles), tips brown
    cx, cy, R = 0.50, 0.30, 0.42
    d1 = np.hypot((u - cx) * 1.0, (v - cy) * w / h * 1.0 / (w / h)) if False else np.hypot(u - cx, (v - cy) * h / w)
    d2 = np.hypot(u - (cx + 0.02), (v - (cy - 0.075)) * h / w)
    band = (d1 < R) & (d2 > R * 0.93) & (v > 0.30) & (v < 0.78)
    edge = (d1 < R + 0.02) & (d2 > R * 0.93 - 0.02) & (v > 0.29) & (v < 0.79)
    out = bg.copy()
    out[edge] = [0.55, 0.38, 0.05]
    shade = np.clip((d1 - R * 0.86) / (R * 0.14), 0, 1)
    yel = np.stack([np.ones_like(shade) * 1.0, 0.86 - 0.18 * shade, 0.05 + 0 * shade], -1)
    out[band] = yel[band]
    hl = band & (np.abs(d1 - R * 0.955) < 0.012)
    out[hl] = [1.0, 0.97, 0.55]
    tip = band & ((u < 0.17) | (u > 0.83))
    out[tip] = [0.42, 0.28, 0.08]
    return out


def rainbow_img(w=450, h=880):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); u = xx / w; v = yy / h
    hh = (u * 0.85 + v * 0.35) % 1.0
    k = lambda n: (n + hh * 6) % 6
    f = lambda n: 1 - np.clip(np.minimum(k(n), 4 - k(n)), 0, 1)
    rgb = np.stack([f(5), f(3), f(1)], -1)
    sat = 0.35 + 0.65 * (1 - np.abs(v - 0.5) * 1.6)[..., None]
    return np.clip(rgb * sat + (1 - sat) * 0.95, 0, 1)


def canvas_img(w=400, h=500):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); u = xx / w; v = yy / h
    rng = np.random.default_rng(4); out = np.ones((h, w, 3), np.float32) * np.array([0.95, 0.92, 0.84])
    out *= (0.96 + 0.04 * rng.random((h, w, 1)))
    r = np.hypot(u - 0.37, (v - 0.40) * h / w) < 0.27; g = np.hypot(u - 0.63, (v - 0.40) * h / w) < 0.27
    out[r] = [0.82, 0.12, 0.10]; out[g] = [0.12, 0.62, 0.22]; out[r & g] = [0.36, 0.22, 0.10]
    br = np.hypot(u - 0.5, (v - 0.80) * h / w * 1.6) < 0.16
    out[br] = [0.40, 0.25, 0.11]
    return out


def iris_img(n=900):
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) / n - 0.5
    r = np.hypot(xx, yy) * 2; a = np.arctan2(yy, xx)
    rng = np.random.default_rng(7); fib = 0.5 + 0.5 * np.sin(a * 90 + 3 * np.sin(a * 13)) * (0.6 + 0.4 * np.sin(r * 40))
    base = np.stack([0.10 + 0.20 * fib, 0.45 + 0.25 * fib, 0.55 + 0.20 * fib], -1)
    base *= (0.75 + 0.35 * r)[..., None]
    ring = np.clip((r - 0.9) / 0.1, 0, 1)[..., None]
    out = base * (1 - ring) + np.array([0.05, 0.10, 0.14]) * ring
    alpha = (r < 1.0).astype(np.float32)[..., None]
    return np.concatenate([np.clip(out, 0, 1), alpha], -1)


# ================================================================ SET A: the room (giant phone)
H = {}


def build_room():
    before = set(o.name for o in bpy.data.objects)
    ox, oy = P.SETS["room"]; R = P.ROOM
    O = lambda x, y, z=0.0: (ox + x, oy + y, z)
    floor = T("room_floor", "wood_floor", "#9a6a44", size=2.2, rough=0.6, coat=0.15)
    brick = T("room_brick", "red_brick_03", "#a85a42", size=1.8, contrast=0.8, bump=0.4)
    plaster = T("room_plaster", "white_plaster_rough_01", "#d9c7a4", size=2.0, contrast=0.6)
    wood = T("room_wood", "rough_wood", "#6e4a30", size=0.8)
    box("room_floor", (R["x1"] - R["x0"], R["y1"] - R["y0"], 0.1), O((R["x0"] + R["x1"]) / 2, (R["y0"] + R["y1"]) / 2, -0.05), floor)
    box("room_back", (R["x1"] - R["x0"], 0.25, R["h"]), O(0, R["y1"] + 0.125, R["h"] / 2), brick)
    box("room_left", (0.25, R["y1"] - R["y0"], R["h"]), O(R["x0"] - 0.125, (R["y0"] + R["y1"]) / 2, R["h"] / 2), brick)
    box("room_right", (0.25, R["y1"] - R["y0"], R["h"]), O(R["x1"] + 0.125, (R["y0"] + R["y1"]) / 2, R["h"] / 2), plaster)
    box("room_skirt", (R["x1"] - R["x0"], 0.04, 0.14), O(0, R["y1"] - 0.02, 0.07), wood)
    rug = T("room_rug", "quatrefoil_jacquard_fabric", "#3d5d8e", size=1.2, contrast=0.8, rough=0.95, bump=0.2)
    box("room_rug", (3.2, 2.4, 0.012), O(0.0, 0.5, 0.006), rug, bevel=0.004)
    # the giant phone on a low wooden stand
    ph = P.PHONE
    box("phone_stand", (1.15, 0.55, ph["z0"]), O(ph["x"], ph["y"] + 0.05, ph["z0"] / 2), wood, bevel=0.02)
    body = S.flat_mat("phone_body", "#15161a", rough=0.25, coat=0.6)
    box("phone_body", (ph["w"], ph["d"], ph["h"]), O(ph["x"], ph["y"], ph["zc"]), body, bevel=0.075)
    sm = screen_mat()
    me = bpy.data.meshes.new("phone_screen"); sw, sh = ph["w"] - 0.08, ph["h"] - 0.12
    me.from_pydata([(-sw / 2, 0, -sh / 2), (sw / 2, 0, -sh / 2), (sw / 2, 0, sh / 2), (-sw / 2, 0, sh / 2)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(); [setattr(uv.data[i], "uv", c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
    me.materials.append(sm); so = bpy.data.objects.new("phone_screen", me); sc.collection.objects.link(so)
    so.location = O(ph["x"], P.SCREEN_Y, ph["zc"])
    ball("phone_cam", 0.018, O(ph["x"], P.SCREEN_Y - 0.003, ph["z0"] + ph["h"] - 0.035), S.flat_mat("phone_lens", "#050507", rough=0.1, coat=1.0))
    # dressing (Poly Haven CC0)
    asset("Shelf_01", O(-3.05, 2.55), 0.0, 1.95)
    asset("book_encyclopedia_set_01", O(-3.05, 2.55, 1.95), 0.0, 0.3)
    asset("potted_plant_01", O(3.35, 2.3), 0.4, 1.35)
    asset("potted_plant_02", O(-3.6, 0.2), 1.0, 0.85)
    asset("ArmChair_01", O(2.75, 0.95), -0.55, 0.95)
    asset("side_table_01", O(-1.9, 1.15), 0.2, 0.62)
    asset("bananas", O(-1.9, 1.15, 0.62), 0.6, 0.2)
    asset("ceramic_vase_02", O(2.0, 2.75), 0.0, 0.55)
    # a window on the right wall (soft sky glow, not a second shadow: emission only)
    win = S.flat_mat("room_window", "#cfe2ff", rough=0.5, emit=1.6)
    me2 = box("room_window", (0.02, 1.3, 1.5), O(R["x1"] - 0.01, 1.6, 1.75), win)
    box("room_winframe", (0.08, 1.45, 0.08), O(R["x1"] - 0.03, 1.6, 1.0), wood); box("room_winframe2", (0.08, 1.45, 0.08), O(R["x1"] - 0.03, 1.6, 2.5), wood)
    key = S.sun(225.0, 48.0, 5.2, "#fff0d8", angle=3.0, name="room_key"); S.bounce_fill(key, 0.4, "#ffe2c4")
    adopt(before, "set_room")
    H["screen_mat"] = sm


def screen_mat():
    """the phone screen: the picture, and (macro > 0) the same picture as real R/G/B subpixel stripes"""
    m = bpy.data.materials.new("screen"); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links.new
    N.remove(N["Principled BSDF"]); out = N["Material Output"]
    ib = img_from("banana", banana_img()); ir = img_from("rainbow", rainbow_img())
    tc = N.new("ShaderNodeTexCoord")
    NX, NY = 45.0, 88.0
    mul = N.new("ShaderNodeVectorMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = (NX, NY, 1.0); L(tc.outputs["UV"], mul.inputs[0])
    flo = N.new("ShaderNodeVectorMath"); flo.operation = "FLOOR"; L(mul.outputs[0], flo.inputs[0])
    fra = N.new("ShaderNodeVectorMath"); fra.operation = "FRACTION"; L(mul.outputs[0], fra.inputs[0])
    add = N.new("ShaderNodeVectorMath"); add.operation = "ADD"; add.inputs[1].default_value = (0.5, 0.5, 0.0); L(flo.outputs[0], add.inputs[0])
    dv = N.new("ShaderNodeVectorMath"); dv.operation = "DIVIDE"; dv.inputs[1].default_value = (NX, NY, 1.0); L(add.outputs[0], dv.inputs[0])
    vr = N.new("ShaderNodeValue"); vr.name = "rainbow"; vr.outputs[0].default_value = 0.0
    vm = N.new("ShaderNodeValue"); vm.name = "macro"; vm.outputs[0].default_value = 0.0

    def pic(vec):
        a = N.new("ShaderNodeTexImage"); a.image = ib; a.extension = "EXTEND"; L(vec, a.inputs["Vector"])
        b = N.new("ShaderNodeTexImage"); b.image = ir; b.extension = "EXTEND"; L(vec, b.inputs["Vector"])
        mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; L(vr.outputs[0], MI(mx, "Factor_Float")); L(a.outputs["Color"], MI(mx, "A_Color")); L(b.outputs["Color"], MI(mx, "B_Color"))
        return MO(mx, "Result_Color")
    smooth = pic(tc.outputs["UV"]); cellc = pic(dv.outputs[0])
    sf = N.new("ShaderNodeSeparateXYZ"); L(fra.outputs[0], sf.inputs[0])

    def band(sock, lo, hi):
        g = N.new("ShaderNodeMath"); g.operation = "GREATER_THAN"; g.inputs[1].default_value = lo; L(sock, g.inputs[0])
        l = N.new("ShaderNodeMath"); l.operation = "LESS_THAN"; l.inputs[1].default_value = hi; L(sock, l.inputs[0])
        m_ = N.new("ShaderNodeMath"); m_.operation = "MULTIPLY"; L(g.outputs[0], m_.inputs[0]); L(l.outputs[0], m_.inputs[1]); return m_.outputs[0]
    vy = band(sf.outputs["Y"], 0.07, 0.93)
    sc_ = N.new("ShaderNodeSeparateColor"); L(cellc, sc_.inputs["Color"])
    cc = N.new("ShaderNodeCombineColor")
    for ch, (lo, hi) in zip(("Red", "Green", "Blue"), ((0.05, 0.30), (0.37, 0.63), (0.70, 0.95))):
        m1 = N.new("ShaderNodeMath"); m1.operation = "MULTIPLY"; L(sc_.outputs[ch], m1.inputs[0]); L(band(sf.outputs["X"], lo, hi), m1.inputs[1])
        m2 = N.new("ShaderNodeMath"); m2.operation = "MULTIPLY"; L(m1.outputs[0], m2.inputs[0]); L(vy, m2.inputs[1])
        m3 = N.new("ShaderNodeMath"); m3.operation = "MULTIPLY"; m3.inputs[1].default_value = 2.6; L(m2.outputs[0], m3.inputs[0])
        L(m3.outputs[0], cc.inputs[ch])
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; L(vm.outputs[0], MI(mx, "Factor_Float")); L(smooth, MI(mx, "A_Color")); L(cc.outputs["Color"], MI(mx, "B_Color"))
    em = N.new("ShaderNodeEmission"); em.inputs["Strength"].default_value = 2.2; L(MO(mx, "Result_Color"), em.inputs["Color"])
    gl = N.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = 0.12; gl.inputs["Color"].default_value = (0.04, 0.04, 0.045, 1)
    ad = N.new("ShaderNodeAddShader"); L(em.outputs[0], ad.inputs[0]); L(gl.outputs[0], ad.inputs[1]); L(ad.outputs[0], out.inputs["Surface"])
    return m


# ================================================================ SET B: the painter's workshop
def build_shop():
    before = set(o.name for o in bpy.data.objects)
    ox, oy = P.SETS["shop"]; R = P.SHOP
    O = lambda x, y, z=0.0: (ox + x, oy + y, z)
    floor = T("shop_floor", "worn_planks", "#8a6846", size=2.4)
    wall = T("shop_wall", "white_plaster_rough_01", "#e6d6b6", size=2.2, contrast=0.6)
    wains = T("shop_wains", "wood_planks", "#7a5236", size=1.4)
    top = T("shop_top", "wood_table_worn", "#8e6342", size=1.2)
    wood = T("shop_wood", "rough_wood", "#7a5234", size=0.8)
    metal = PL.tex_mat("shop_metal", "metal_plate", "#b4b8bc", contrast=0.5, size=0.5, proj="BOX", rough=0.35, metal=0.7, bump=0.1)
    box("shop_floor", (R["x1"] - R["x0"], R["y1"] - R["y0"], 0.1), O(0, (R["y0"] + R["y1"]) / 2, -0.05), floor)
    box("shop_back", (R["x1"] - R["x0"], 0.25, R["h"]), O(0, R["y1"] + 0.125, R["h"] / 2), wall)
    box("shop_wains", (R["x1"] - R["x0"], 0.04, 1.0), O(0, R["y1"] - 0.02, 0.5), wains)
    for s_ in (-1, 1):
        box("shop_side%d" % s_, (0.25, R["y1"] - R["y0"], R["h"]), O(s_ * (R["x1"] + 0.125), (R["y0"] + R["y1"]) / 2, R["h"] / 2), wall)
    Bn = P.BENCH
    box("bench_top", (Bn["w"], Bn["d"], 0.06), O(Bn["x"], Bn["y"], Bn["h"] - 0.03), top, bevel=0.01)
    box("bench_front", (Bn["w"] - 0.1, 0.03, Bn["h"] - 0.12), O(Bn["x"], Bn["y"] - Bn["d"] / 2 + 0.04, (Bn["h"] - 0.06) / 2 + 0.02), wood)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box("bench_leg", (0.07, 0.07, Bn["h"] - 0.06), O(Bn["x"] + sx * (Bn["w"] / 2 - 0.06), Bn["y"] + sy * (Bn["d"] / 2 - 0.06), (Bn["h"] - 0.06) / 2), wood)
    # easel + canvas (a red and a green blob of paint that mix to brown where they overlap)
    ex, ey = P.EASEL
    for s_ in (-1, 1):
        lg = box("easel_leg%d" % s_, (0.05, 0.05, 2.0), O(ex + s_ * 0.33, ey, 1.0), wood); lg.rotation_euler = (0.08, s_ * -0.12, 0)
    bk = box("easel_back", (0.05, 0.05, 1.9), O(ex, ey + 0.35, 0.95), wood); bk.rotation_euler = (-0.25, 0, 0)
    box("easel_shelf", (0.8, 0.09, 0.04), O(ex, ey - 0.06, 0.82), wood)
    cm = S.image_mat("canvas_mat", "", 0.8) if False else None
    cim = img_from("canvas", canvas_img())
    cmat = bpy.data.materials.new("canvas"); cmat.use_nodes = True; nt = cmat.node_tree; t = nt.nodes.new("ShaderNodeTexImage"); t.image = cim
    nt.links.new(t.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"]); nt.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.85
    me = bpy.data.meshes.new("canvas"); w, h = 0.78, 0.98
    me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(); [setattr(uv.data[i], "uv", c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
    me.materials.append(cmat); co = bpy.data.objects.new("canvas", me); sc.collection.objects.link(co); co.location = O(ex, ey - 0.07, 1.35)
    co.rotation_euler = (0.08, 0, 0); co.modifiers.new("th", "SOLIDIFY").thickness = 0.03
    # paint cans on blocks either side of the bucket; each tips toward the bucket about its inner bottom edge
    bt = Bn["h"]
    H["cans"] = {}
    for nm, (cx, cy), col, sgn in (("red", P.CANS["red"], "#c8201a", 1), ("green", P.CANS["green"], "#1f9a3a", -1)):
        box("block_" + nm, (0.26, 0.26, 0.24), O(cx, cy, bt + 0.12), wood, bevel=0.01)
        piv = bpy.data.objects.new("canpiv_" + nm, None); sc.collection.objects.link(piv); piv.location = O(cx + sgn * 0.105, cy, bt + 0.24)
        can = cyl("can_" + nm, 0.105, 0.25, (0, 0, 0), metal); can.parent = piv; can.location = (-sgn * 0.105, 0, 0)
        lab = cyl("canlab_" + nm, 0.108, 0.12, (0, 0, 0), S.flat_mat("paintlab_" + nm, col, rough=0.5, coat=0.2)); lab.parent = can; lab.location = (0, 0, 0.06)
        dsk = cyl("canpaint_" + nm, 0.095, 0.006, (0, 0, 0), S.flat_mat("paint_" + nm, col, rough=0.15, coat=0.6)); dsk.parent = can; dsk.location = (0, 0, 0.235)
        mouth = bpy.data.objects.new("canmouth_" + nm, None); sc.collection.objects.link(mouth); mouth.parent = can; mouth.location = (sgn * 0.09, 0, 0.25)
        st = cyl("stream_" + nm, 0.022, 1.0, (0, 0, 0), S.flat_mat("paint_" + nm, col)); st.hide_render = True
        H["cans"][nm] = dict(piv=piv, sgn=sgn, mouth=mouth, stream=st)
    bx, by = P.BUCKET
    asset("wooden_bucket_01", O(bx, by, bt), 0.0, 0.3)
    pm = bpy.data.materials.new("bucket_paint"); pm.use_nodes = True; nt = pm.node_tree; N = nt.nodes; L = nt.links.new; b = N["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.12; b.inputs["Coat Weight"].default_value = 0.5
    tc = N.new("ShaderNodeTexCoord"); wv = N.new("ShaderNodeTexWave"); wv.wave_type = "RINGS"; wv.inputs["Scale"].default_value = 3.0
    wv.inputs["Distortion"].default_value = 6.0; wv.inputs["Detail"].default_value = 2.0; L(tc.outputs["Object"], wv.inputs["Vector"])
    m1 = N.new("ShaderNodeMix"); m1.data_type = "RGBA"; L(wv.outputs["Fac"], MI(m1, "Factor_Float")); MI(m1, "A_Color").default_value = lin("#c8201a"); MI(m1, "B_Color").default_value = lin("#1f9a3a")
    v0 = N.new("ShaderNodeValue"); v0.name = "brown"; m2 = N.new("ShaderNodeMix"); m2.data_type = "RGBA"; L(v0.outputs[0], MI(m2, "Factor_Float"))
    L(MO(m1, "Result_Color"), MI(m2, "A_Color")); MI(m2, "B_Color").default_value = lin("#5e3a1c"); L(MO(m2, "Result_Color"), b.inputs["Base Color"])
    v1 = N.new("ShaderNodeValue"); v1.name = "swirl"
    m3 = N.new("ShaderNodeMix"); m3.data_type = "RGBA"; L(v1.outputs[0], MI(m3, "Factor_Float")); MI(m3, "A_Color").default_value = lin("#d8d2c4"); L(MO(m2, "Result_Color"), MI(m3, "B_Color"))
    L(MO(m3, "Result_Color"), b.inputs["Base Color"])
    cyl("bucket_paint", 0.125, 0.01, O(bx, by, bt + 0.235), pm)
    H["bucket_mat"] = pm
    asset("painted_wooden_shelves", O(-3.25, 2.55), 0.0, 1.9)
    asset("spray_paint_bottles", O(0.85, 1.0, bt), 0.3, 0.2)
    asset("metal_tool_chest", O(3.15, 2.45), 0.0, 1.05)
    asset("planter_pot_clay", O(2.4, 2.6), 0.0, 0.45)
    asset("ceramic_vase_02", O(-3.25, 2.55, 1.9), 0.0, 0.35)
    for i, (c, x) in enumerate((("#d22a1e", -0.9), ("#2aa04a", -0.45), ("#5e3a1c", 0.0), ("#2a58c8", 0.45), ("#f2c81a", 0.9))):
        box("swatch%d" % i, (0.32, 0.015, 0.32), O(x + 0.9, R["y1"] - 0.01, 1.75), S.flat_mat("sw%d" % i, c, rough=0.6))
    key = S.sun(210.0, 50.0, 5.0, "#fff2dc", angle=3.0, name="shop_key"); S.bounce_fill(key, 0.4, "#ffe4c8")
    adopt(before, "set_shop")


# ================================================================ SET C: inside the eye (three sensors, brain)
def build_eye():
    before = set(o.name for o in bpy.data.objects)
    ox, oy = P.SETS["eye"]; R = P.EYE
    O = lambda x, y, z=0.0: (ox + x, oy + y, z)
    floor = T("eye_floor", "slate_floor", "#4a4258", size=2.0, contrast=0.8, rough=0.55, coat=0.2)
    wall = T("eye_wall", "concrete_wall_008", "#7a2a3c", size=2.6, contrast=0.85, bump=0.35)
    box("eye_floor", (R["x1"] - R["x0"], R["y1"] - R["y0"], 0.1), O(0, (R["y0"] + R["y1"]) / 2, -0.05), floor)
    box("eye_back", (R["x1"] - R["x0"], 0.25, R["h"]), O(0, R["y1"] + 0.125, R["h"] / 2), wall)
    for s_ in (-1, 1):
        box("eye_side%d" % s_, (0.25, R["y1"] - R["y0"], R["h"]), O(s_ * (R["x1"] + 0.125), (R["y0"] + R["y1"]) / 2, R["h"] / 2), wall)
    # iris painted round the pupil window on the back wall
    wx, wy, wz, wr = P.WINDOW
    ii = img_from("iris", iris_img())
    im = bpy.data.materials.new("iris"); im.use_nodes = True; nt = im.node_tree; t = nt.nodes.new("ShaderNodeTexImage"); t.image = ii
    b = nt.nodes["Principled BSDF"]; nt.links.new(t.outputs["Color"], b.inputs["Base Color"]); nt.links.new(t.outputs["Alpha"], b.inputs["Alpha"])
    b.inputs["Roughness"].default_value = 0.4; b.inputs["Coat Weight"].default_value = 0.4
    b.inputs["Emission Color"].default_value = (1, 1, 1, 1); nt.links.new(t.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 0.25
    me = bpy.data.meshes.new("iris"); s_ = 2.0
    me.from_pydata([(-s_, 0, -s_), (s_, 0, -s_), (s_, 0, s_), (-s_, 0, s_)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(); [setattr(uv.data[i], "uv", c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
    me.materials.append(im); io = bpy.data.objects.new("iris", me); sc.collection.objects.link(io); io.location = O(wx, R["y1"] - 0.015, wz)
    pw = emit_mat("pupil_window", "#fff0c0", 3.0, base="#06060a")
    pwo = cyl("pupil_window", wr, 0.02, (0, 0, 0), pw); pwo.rotation_euler = (math.pi / 2, 0, 0); pwo.location = O(wx, R["y1"] - 0.03, wz)
    H["pupil_mat"] = pw
    # pedestals + cone sensors
    gun = PL.tex_mat("eye_metal", "metal_plate", "#5c6270", contrast=0.5, size=0.6, proj="BOX", rough=0.35, metal=0.75, bump=0.1)
    H["cones"] = {}
    for nm, col in (("red", "#ff2a1a"), ("green", "#22e04a"), ("blue", "#2a6aff"), ("yellow", None)):
        px_, py_ = P.PED[nm]
        cyl("ped_" + nm, 0.27, P.PED_H, O(px_, py_, 0.0), gun)
        cyl("pedcap_" + nm, 0.3, 0.05, O(px_, py_, P.PED_H), gun)
        if col is None:
            ym = emit_mat("dash_yellow", "#ffd21a", 1.2, base="#c8a010"); set_on(ym, 1.0)
            for k in range(12):
                a = 2 * math.pi * k / 12
                d = box("dash%d" % k, (0.09, 0.03, 0.02), O(px_ + 0.24 * math.cos(a), py_ + 0.24 * math.sin(a), P.PED_H + 0.06), ym); d.rotation_euler = (0, 0, a + math.pi / 2)
            continue
        cm = emit_mat("cone_" + nm, col, 9.0, base=col)
        cmb = cm.node_tree.nodes["Principled BSDF"]; cmb.inputs["Roughness"].default_value = 0.25; cmb.inputs["Coat Weight"].default_value = 0.7
        c = cyl("cone_" + nm, 0.2, P.CONE_H, O(px_, py_, P.PED_H + 0.05), cm, r2=0.035); c.visible_shadow = False
        tipb = ball("conetip_" + nm, 0.05, O(px_, py_, P.PED_H + 0.05 + P.CONE_H), cm)
        lt = pt_light("conel_" + nm, O(px_, py_, P.PED_H + 0.3), col, 0.12)
        H["cones"][nm] = dict(mat=cm, light=lt)
    # the optic nerve: wires from each sensor to the brain, pulses run along the lit ones
    bx_, by_, bz_, br_ = P.BRAIN
    H["wires"] = {}
    for nm, col in (("red", "#a8241c"), ("green", "#1e7a34"), ("blue", "#2a4a9a")):
        px_, py_ = P.PED[nm]
        pts = [(px_, py_ + 0.28, 0.08), (px_ * 0.7, py_ + 0.9, 0.06), (bx_ + px_ * 0.12, by_ - 0.1, 0.06), (bx_ + px_ * 0.08, by_, 0.9),
               (bx_ + px_ * 0.05, by_, bz_ - br_ * 0.55)]
        wm = S.flat_mat("wire_" + nm, col, rough=0.4, coat=0.3)
        cd = bpy.data.curves.new("wire_" + nm, "CURVE"); cd.dimensions = "3D"; cd.bevel_depth = 0.03; cd.bevel_resolution = 3
        sp = cd.splines.new("NURBS"); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = 3
        for i, p_ in enumerate(pts): sp.points[i].co = (ox + p_[0], oy + p_[1], p_[2], 1.0)
        cd.materials.append(wm); wo = bpy.data.objects.new("wire_" + nm, cd); sc.collection.objects.link(wo)
        pl = emit_mat("pulse_" + nm, {"red": "#ff3a2a", "green": "#3aff5a", "blue": "#3a7aff"}[nm], 12.0, base="#ffffff"); set_on(pl, 1.0)
        pu = ball("pulse_" + nm, 0.075, O(0, 0, -5), pl); pu.visible_shadow = False
        H["wires"][nm] = dict(pts=[Vector((ox + p_[0], oy + p_[1], p_[2])) for p_ in pts], pulse=pu)
    # brain: wrinkly pink clay
    bm_ = B.clay("brain", "#e7899f", rough=0.5, coat=0.15, bump=0.0)
    bm_ = bm_.copy(); bm_.name = "brain_glow"; nt = bm_.node_tree; bb = nt.nodes["Principled BSDF"]
    bb.inputs["Emission Color"].default_value = lin("#ffd21a"); v = nt.nodes.new("ShaderNodeValue"); v.name = "on"
    mu = nt.nodes.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = 3.2; nt.links.new(v.outputs[0], mu.inputs[0]); nt.links.new(mu.outputs[0], bb.inputs["Emission Strength"])
    bo = ball("brain", br_, O(bx_, by_, bz_), bm_, seg=96); bo.scale = (1.15, 0.92, 0.82)
    sub = bo.modifiers.new("sub", "SUBSURF"); sub.levels = 1; sub.render_levels = 2
    tx = bpy.data.textures.new("brainfold", "VORONOI"); tx.noise_scale = 0.16; tx.distance_metric = "DISTANCE"
    dsp = bo.modifiers.new("fold", "DISPLACE"); dsp.texture = tx; dsp.strength = -0.06; dsp.texture_coords = "LOCAL"
    gap = box("brain_split", (0.02, 1.6, 1.4), O(bx_, by_, bz_ + 0.05), S.flat_mat("brain_split", "#9a4a5e", rough=0.6))
    H["brain_mat"] = bm_; H["brain_light"] = pt_light("brain_light", O(bx_, by_ - 1.0, bz_ - 0.2), "#ffd21a", 0.4)
    # the yellow beam: from the pupil window to the floor between red and green
    hx_, hy_ = P.BEAM_HIT
    a, b2 = Vector(O(wx, R["y1"] - 0.05, wz)), Vector(O(hx_, hy_, 0.0))
    bmat = bpy.data.materials.new("beam"); bmat.use_nodes = True; nt = bmat.node_tree; N = nt.nodes; N.remove(N["Principled BSDF"])
    tr = N.new("ShaderNodeBsdfTransparent"); em = N.new("ShaderNodeEmission"); em.inputs["Color"].default_value = lin("#ffd84a")
    v = N.new("ShaderNodeValue"); v.name = "on"; mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = 2.4
    nt.links.new(v.outputs[0], mu.inputs[0]); nt.links.new(mu.outputs[0], em.inputs["Strength"])
    ms = N.new("ShaderNodeMixShader"); ms.inputs[0].default_value = 0.42; nt.links.new(tr.outputs[0], ms.inputs[1]); nt.links.new(em.outputs[0], ms.inputs[2])
    ad = N.new("ShaderNodeAddShader"); nt.links.new(ms.outputs[0], ad.inputs[0]); nt.links.new(tr.outputs[0], ad.inputs[1])
    nt.links.new(ms.outputs[0], N["Material Output"].inputs["Surface"])
    L_ = (b2 - a).length
    bo2 = cyl("beam", 0.17, L_, (0, 0, 0), bmat, r2=0.26); bo2.location = a
    bo2.rotation_mode = "QUATERNION"; bo2.rotation_quaternion = (b2 - a).to_track_quat("Z", "Y")
    bo2.visible_shadow = False; bo2.visible_diffuse = False; bo2.visible_glossy = False
    hit = emit_mat("beam_hit", "#ffd84a", 4.0, base="#4a3a10"); ho = cyl("beam_hit", 0.3, 0.004, O(hx_, hy_, 0.002), hit); ho.scale = (1.0, 0.6, 1.0)
    H["beam"] = dict(obj=bo2, mat=bmat, hit=hit, light=pt_light("beam_light", O(hx_, hy_ - 0.1, 0.5), "#ffd84a", 0.3))
    for o in (bo2, ho): o.hide_render = True
    # dust motes in the dark (emissive flecks, drift slowly)
    mt = S.motes(O(0, 1.5, 2.2), (8.0, 6.0, 4.0), 260, "#ffe8d8", r=(0.004, 0.01), seed=3, emit=0.5)
    piv = bpy.data.objects.new("motes_piv", None); sc.collection.objects.link(piv); piv.location = O(0, 1.5, 2.2)
    mt.parent = piv; mt.location = (0, 0, 0); H["motes"] = piv
    key = S.sun(235.0, 62.0, 1.7, "#c4ccff", angle=3.0, name="eye_key"); S.bounce_fill(key, 0.35, "#d0b8ff")
    adopt(before, "set_eye")


# ================================================================ SET D: the engineers' lab (three giant bulbs)
def build_lab():
    before = set(o.name for o in bpy.data.objects)
    ox, oy = P.SETS["lab"]; R = P.LAB
    O = lambda x, y, z=0.0: (ox + x, oy + y, z)
    floor = T("lab_floor", "concrete_floor_02", "#9a9894", size=2.4, rough=0.6, coat=0.1)
    wall = T("lab_wall", "white_bricks", "#eeece6", size=1.6, contrast=0.4)
    top = PL.tex_mat("lab_top", "metal_plate", "#a8aeb6", contrast=0.5, size=0.6, proj="BOX", rough=0.35, metal=0.6, bump=0.1)
    leg = S.flat_mat("lab_leg", "#3c4450", rough=0.4, metal=0.6)
    wood = T("lab_wood", "rough_wood", "#6a4a30", size=0.8)
    box("lab_floor", (R["x1"] - R["x0"], R["y1"] - R["y0"] + 2, 0.1), O(0, (R["y0"] + R["y1"]) / 2, -0.05), floor)
    box("lab_back", (R["x1"] - R["x0"], 0.25, R["h"]), O(0, P.LAB_WALL_Y + 0.125, R["h"] / 2), wall)
    for s_ in (-1, 1):
        box("lab_side%d" % s_, (0.25, P.LAB_WALL_Y - R["y0"], R["h"]), O(s_ * (R["x1"] + 0.125), (R["y0"] + P.LAB_WALL_Y) / 2, R["h"] / 2), wall)
    Bn = P.LBENCH
    box("lbench_top", (Bn["w"], Bn["d"], 0.05), O(0, Bn["y"], Bn["h"] - 0.025), top, bevel=0.008)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box("lbench_leg", (0.05, 0.05, Bn["h"] - 0.05), O(sx * (Bn["w"] / 2 - 0.06), Bn["y"] + sy * (Bn["d"] / 2 - 0.06), (Bn["h"] - 0.05) / 2), leg)
    box("lbench_shelf", (Bn["w"] - 0.1, Bn["d"] - 0.1, 0.03), O(0, Bn["y"], 0.25), top)
    box("bulb_riser", (1.7, 0.32, 0.18), O(0, Bn["y"] + 0.12, Bn["h"] + 0.09), wood, bevel=0.01)
    base_z = Bn["h"] + 0.18
    brass = S.flat_mat("brass", "#b08a3a", rough=0.3, metal=0.9)
    H["bulbs"] = {}
    for nm, col, glass in (("red", "#ff2418", "#e8a8a0"), ("green", "#1aff3a", "#a8e8b0"), ("blue", "#2a5cff", "#a8b8f0")):
        bx = P.BULBS[nm]; by = Bn["y"] + 0.12
        cyl("socket_" + nm, 0.07, 0.07, O(bx, by, base_z), brass)
        cyl("screw_" + nm, 0.06, 0.09, O(bx, by, base_z + 0.07), brass)
        gm = emit_mat("bulb_" + nm, col, 14.0, base=glass)
        gb = gm.node_tree.nodes["Principled BSDF"]; gb.inputs["Roughness"].default_value = 0.08; gb.inputs["Coat Weight"].default_value = 1.0
        nk = cyl("neck_" + nm, 0.065, 0.1, O(bx, by, base_z + 0.15), gm, r2=0.1); nk.visible_shadow = False
        gl = ball("bulb_" + nm, 0.16, O(bx, by, base_z + 0.37), gm); gl.visible_shadow = False
        lt = pt_light("bulbl_" + nm, O(bx, by, base_z + 0.37), col, 0.08)
        H["bulbs"][nm] = dict(mat=gm, light=lt)
    asset("power_box_01", O(-1.75, P.LAB_WALL_Y - 0.12, 0.9), 0.0, 0.55)
    asset("industrial_microscope", O(2.55, 1.1, 0.0), -0.5, 0.75)
    asset("chemistry_set", O(1.05, Bn["y"] - 0.05, Bn["h"]), 0.0, 0.32)
    asset("metal_toolbox", O(-2.6, 0.9), 0.4, 0.35)
    asset("Shelf_01", O(3.3, 1.2), -0.2, 1.9)
    asset("metal_stool_01", O(-2.1, 0.2), 0.3, 0.65)
    key = S.sun(220.0, 55.0, 4.2, "#f4f6ff", angle=3.0, name="lab_key"); S.bounce_fill(key, 0.4, "#e8eeff")
    adopt(before, "set_lab")


# ================================================================ SET E: outdoors (a real banana in daylight)
def build_out():
    before = set(o.name for o in bpy.data.objects)
    ox, oy = P.SETS["out"]
    O = lambda x, y, z=0.0: (ox + x, oy + y, z)
    def gz(x, y): return 0.06 * S.fbm(x, y, s=0.12, oct=3) * min(1.0, math.hypot(x - ox, y - oy) / 3.0)
    gm = S.ground_mat("out_ground", [("leafy_grass", "#5f7f34", 1.8, 0.45), ("sparse_grass", "#76803f", 1.5, 0.45)])
    def g1(x, y): return 0.5 + 0.5 * math.sin(x * 0.31) * math.cos(y * 0.23)
    S.ground("out_ground", (90.0, 90.0), (120, 120), gz, gm, attrs={"g1": g1}, center=(ox, oy + 30.0))
    def treeregion(rng):
        x = rng.uniform(-22, 22); y = rng.uniform(7, 40)
        return (ox + x, oy + y) if abs(x) > 2.5 or y > 12 else None
    try: S.trees(9, treeregion, gz, h=(6, 9), seed=4, leaf="#86a85a")
    except Exception as e: print("YQ trees", e, flush=True)
    def grassregion(rng):
        x = rng.uniform(-6, 6); y = rng.uniform(-1.5, 9)
        if abs(x - P.OUT_TABLE[0]) < 0.9 and abs(y - P.OUT_TABLE[1]) < 0.7: return None
        if abs(x - P.HOST_OUT[0]) < 0.5 and abs(y - P.HOST_OUT[1]) < 0.5: return None
        return (ox + x, oy + y)
    try: S.grass_scatter(420, grassregion, gz, tint=("#2a3a18", "#6a8a3a", "#c8d080"), h=(0.25, 0.5), seed=6, low=1)
    except Exception as e: print("YQ grass", e, flush=True)
    asset("WoodenTable_01", O(P.OUT_TABLE[0], P.OUT_TABLE[1]), 0.0, 0.78)
    asset("bananas", O(P.OUT_TABLE[0], P.OUT_TABLE[1], 0.78), 0.4, 0.26)
    asset("planter_pot_clay", O(P.OUT_TABLE[0] + 0.85, P.OUT_TABLE[1] + 0.4), 0.0, 0.45)
    key = S.sun(S.sky_sun_az(210.0), 42.0, 7.0, "#fff0d8", angle=S.KEY_ANGLE, name="out_key"); S.bounce_fill(key, 0.4, "#ffe8c8")
    adopt(before, "set_out")


# ================================================================ build
t_b = time.time()
build_room(); build_shop(); build_eye(); build_lab(); build_out()
print("YQ sets built %.1fs" % (time.time() - t_b), flush=True)
cast = {}
before = set(o.name for o in bpy.data.objects)
for nm, spec in P.CAST.items():
    c = coll("cast_" + nm); cast[nm] = B.Bean(nm, spec, c)
# the host's giant magnifier (brass rim, glass, wooden handle) in her L hand; the painter's brush in his R hand
mag_root = bpy.data.objects.new("magnifier", None); sc.collection.objects.link(mag_root)
mag_root.parent = cast["host"].hand("L"); mag_root.location = (0, 0, 0)
hm = S.flat_mat("mag_handle", "#4a2a18", rough=0.45, coat=0.4)
hd = cyl("mag_handle", 0.022, 0.2, (0, 0, -0.06), hm); hd.parent = mag_root
rimm = S.flat_mat("mag_rim", "#c09a40", rough=0.25, metal=0.9)
bpy.ops.mesh.primitive_torus_add(major_radius=0.15, minor_radius=0.014, location=(0, 0, 0)); rim = bpy.context.active_object; rim.name = "mag_rim"
rim.data.materials.append(rimm); rim.parent = mag_root; rim.location = (0, 0, 0.29); rim.rotation_euler = (math.pi / 2, 0, 0)
glm = bpy.data.materials.new("mag_glass"); glm.use_nodes = True; gb = glm.node_tree.nodes["Principled BSDF"]
gb.inputs["Transmission Weight"].default_value = 1.0; gb.inputs["Roughness"].default_value = 0.02; gb.inputs["IOR"].default_value = 1.3
gl = cyl("mag_glass", 0.145, 0.012, (0, 0, 0), glm); gl.parent = mag_root; gl.location = (0, 0.006, 0.29); gl.rotation_euler = (math.pi / 2, 0, 0); gl.visible_shadow = False
cyl("mag_neck", 0.018, 0.16, (0, 0, 0), rimm).parent = mag_root
bpy.data.objects["mag_neck"].location = (0, 0, 0.13)
brush = bpy.data.objects.new("brush", None); sc.collection.objects.link(brush); brush.parent = cast["painter"].hand("R")
bh = cyl("brush_handle", 0.012, 0.3, (0, 0, 0), S.flat_mat("brush_h", "#c8a060", rough=0.5, coat=0.3)); bh.parent = brush; bh.location = (0, 0, -0.05)
bt_ = cyl("brush_tip", 0.016, 0.06, (0, 0, 0), S.flat_mat("paint_red", "#c8201a")); bt_.parent = brush; bt_.location = (0, 0, 0.25)
for o in bpy.data.objects:
    if o.name in before: continue
    if o.name.startswith(("mag", "brush")):
        for uc in list(o.users_collection): uc.objects.unlink(o)
        coll("cast_host" if o.name.startswith("mag") else "cast_painter").objects.link(o)
for nm in cast: cast[nm].objs = list(coll("cast_" + nm).objects)
S.one_shadow_check()

cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(cam); sc.camera = cam
cd.sensor_fit = "AUTO"; cd.sensor_width = 36.0; cd.clip_start = 0.03; cd.clip_end = 1500
cd.dof.use_dof = True; cd.dof.aperture_fstop = 5.6; cd.dof.aperture_blades = 7
cam.rotation_mode = "QUATERNION"
EXPO = {"room": 0.0, "shop": 0.0, "eye": 0.55, "lab": 0.1, "out": -0.1}
WORLD_S = {"room": (0.35, 0.3), "shop": (0.35, 0.3), "eye": (0.12, 0.1), "lab": (0.35, 0.3), "out": (1.0, 1.0)}
print("YQ build done %.1fs" % (time.time() - T0), flush=True)


# ================================================================ per-frame state
STATE = {"set": None}


def along(pts, u):
    seg = [(pts[i + 1] - pts[i]).length for i in range(len(pts) - 1)]; L = sum(seg); d = u * L
    for i, s in enumerate(seg):
        if d <= s: return pts[i].lerp(pts[i + 1], d / s if s else 0)
        d -= s
    return pts[-1]


def update(f):
    s = P.shot_at(f); t = f / P.FPS; st = s["set"]
    if STATE["set"] != st:
        for nm, c in COLLS.items():
            if nm.startswith("set_"): c.hide_render = (nm != "set_" + st)
        STATE["set"] = st
        sc.view_settings.exposure = EXPO[st]
        BGS[0].inputs["Strength"].default_value = WORLD_S[st][1]
        if len(BGS) > 1: BGS[1].inputs["Strength"].default_value = WORLD_S[st][0]
    e, g, L = P.cam_at(f)
    cam.location = e; cam.rotation_quaternion = (Vector(g) - Vector(e)).to_track_quat("-Z", "Y"); cd.lens = L
    cd.dof.focus_distance = (Vector(g) - Vector(e)).length
    # cast
    for nm, b in cast.items():
        spot = P.ACT_SPOT[nm].get(st)
        on = spot is not None and nm in s["cast"]
        if COLLS["cast_" + nm].hide_render != (not on): COLLS["cast_" + nm].hide_render = not on
        if not on: continue
        ox, oy = P.SETS[st]; b.place(ox + spot[0], oy + spot[1], spot[2])
        b.pose(P.pose_at(nm, f), t, P.talk_at(f) if nm == "host" else 0.0)
    if st == "room":
        m = H["screen_mat"].node_tree.nodes
        m["macro"].outputs[0].default_value = P.macro_at(f)
        m["rainbow"].outputs[0].default_value = 1.0 if P.screen_at(f) == "rainbow" else 0.0
    if st == "shop":
        pa = P.paint(f)
        for nm, c in H["cans"].items():
            k = pa[nm]; c["piv"].rotation_euler = (0, c["sgn"] * math.radians(112.0) * k, 0)
            bpy.context.view_layer.update()
            st_ = c["stream"]
            if k > 0.72:
                a = c["mouth"].matrix_world.translation.copy(); bxy = Vector((P.SETS["shop"][0] + P.BUCKET[0] + 0.03 * c["sgn"] * -1, P.SETS["shop"][1] + P.BUCKET[1], P.BENCH["h"] + 0.24))
                ln = max(0.02, (a - bxy).length); st_.location = bxy; st_.rotation_mode = "QUATERNION"
                st_.rotation_quaternion = (a - bxy).to_track_quat("Z", "Y"); grow = min(1.0, (k - 0.72) / 0.12)
                st_.scale = (grow, grow, ln); st_.hide_render = False
            else:
                st_.hide_render = True
        nd = H["bucket_mat"].node_tree.nodes; nd["brown"].outputs[0].default_value = pa["brown"]; nd["swirl"].outputs[0].default_value = pa["swirl"]
    if st == "eye":
        cs = P.cones(f)
        for nm, c in H["cones"].items():
            set_on(c["mat"], cs[nm]); c["light"].data.energy = 45.0 * cs[nm]
        bm = P.beam(f)
        H["beam"]["obj"].hide_render = bm <= 0.01; bpy.data.objects["beam_hit"].hide_render = bm <= 0.01
        H["beam"]["mat"].node_tree.nodes["on"].outputs[0].default_value = bm; set_on(H["beam"]["hit"], bm)
        H["beam"]["light"].data.energy = 70.0 * bm; set_on(H["pupil_mat"], 0.15 + bm)
        pu = P.pulses(f)
        for nm, w in H["wires"].items():
            if pu is not None and nm in ("red", "green"): w["pulse"].location = along(w["pts"], pu)
            else: w["pulse"].location = (0, 0, -20)
        gw = P.brain_glow(f)
        H["brain_mat"].node_tree.nodes["on"].outputs[0].default_value = gw * (0.85 + 0.15 * math.sin(t * 9.0))
        H["brain_light"].data.energy = 160.0 * gw
        H["motes"].rotation_euler = (0, 0, t * 0.05)
    if st == "lab":
        bs = P.bulbs(f)
        for nm, b in H["bulbs"].items():
            set_on(b["mat"], bs[nm]); b["light"].data.energy = 16.0 * bs[nm]


# ================================================================ render
FACES = {}; TIM = {"setup_s": round(time.time() - T0, 1), "frames": {}}
for f in FRAMES:
    t1 = time.time()
    sc.frame_set(f + 1)
    update(f)
    bpy.context.view_layer.update()
    s = P.shot_at(f); fc = []
    for nm in s["cast"]:
        if nm not in cast or P.ACT_SPOT[nm].get(s["set"]) is None: continue
        b = cast[nm]
        for e in b.eyes:
            v = world_to_camera_view(sc, cam, e["a"].matrix_world.translation); fc.append((nm, round(v.x, 4), round(1 - v.y, 4), round(v.z, 3)))
    FACES[f] = fc
    sc.render.filepath = os.path.join(OUT, "frames", "f_%04d.png" % f)
    bpy.ops.render.render(write_still=True)
    TIM["frames"][f] = round(time.time() - t1, 2)
    print("YQ frame %d %s %.1fs" % (f, s["id"], TIM["frames"][f]), flush=True)
tag = "%04d" % FRAMES[0]
json.dump(FACES, open(os.path.join(OUT, "faces_%s.json" % tag), "w"))
fr_ = list(TIM["frames"].values())
TIM.update(pct=PCT, spp=SPP, view=VIEW, device=DEV, n=len(fr_), mean=round(sum(fr_) / max(1, len(fr_)), 2), total_s=round(time.time() - T0, 1))
json.dump(TIM, open(os.path.join(OUT, "timing_%s.json" % tag), "w"), indent=1)
print("YQ DONE", json.dumps({k: v for k, v in TIM.items() if k != "frames"}), flush=True)
