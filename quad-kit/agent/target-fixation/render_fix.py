"""Target Fixation — Blender build + render driver (kit conventions).
    blender -b -y --factory-startup -P render_fix.py -- --out out --pct 25 --samples 8 --frames 0,40,120
    blender -b -y --factory-startup -P render_fix.py -- --out out --pct 100 --samples 32 --frames 300-346
Sets: one straight saturated desert road, one tree, one red roadster, the driver
as kit-language cards. One warm low sun (key) + sky bounce fill. ACES 1.3 only.
"""
import bpy, math, os, sys, time, json
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import plan

argv = sys.argv[sys.argv.index("--") + 1:]
A = dict(zip(argv[::2], argv[1::2]))
OUT = A.get("--out", "out")
PCT = int(A.get("--pct", 25))
SPP = int(A.get("--samples", 8))
FR = A.get("--frames", "0")


def parse_frames(spec):
    out = []
    for part in spec.split(","):
        if "-" in part:
            a, b = part.split("-"); out += list(range(int(a), int(b) + 1))
        else:
            out.append(int(part))
    return out


FRAMES = parse_frames(FR)

# wipe to an empty scene FIRST: read_factory_settings invalidates every
# data-block reference created before it (materials included).
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------------------------------------------------------------- materials
def mat(name, rgb, rough=0.62, metallic=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = tuple(c ** 2.2 for c in rgb) + (1.0,)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    return m


ASPHALT = mat("asphalt", (0.16, 0.17, 0.20), 0.95)
SAND = mat("sand", (0.93, 0.62, 0.28), 1.0)
SAND2 = mat("sand2", (0.85, 0.52, 0.22), 1.0)
LINE = mat("line", (0.98, 0.95, 0.85), 0.8)
ROCK = mat("rock", (0.55, 0.38, 0.30), 0.95)
TRUNK = mat("trunk", (0.36, 0.22, 0.12), 0.9)
LEAF1 = mat("leaf1", (0.16, 0.62, 0.20), 0.85)
LEAF2 = mat("leaf2", (0.24, 0.72, 0.24), 0.85)
LEAF3 = mat("leaf3", (0.10, 0.50, 0.16), 0.85)
CARPAINT = mat("carpaint", (0.85, 0.10, 0.12), 0.28, 0.1)
CARDARK = mat("cardark", (0.08, 0.08, 0.10), 0.5)
TYRE = mat("tyre", (0.05, 0.05, 0.06), 0.9)
HUB = mat("hub", (0.75, 0.76, 0.78), 0.35, 0.6)
GLASS = mat("glass", (0.10, 0.16, 0.22), 0.08, 0.2)
SEAT = mat("seat", (0.30, 0.16, 0.10), 0.8)
DUST = mat("dust", (0.92, 0.75, 0.50), 1.0)
DUST.blend_method = "BLEND"
DUST.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.45


def box(name, loc, scale, material, bevel=0.0, parent=None):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.object; o.name = name; o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(material)
    if bevel:
        mod = o.modifiers.new("b", "BEVEL"); mod.width = bevel; mod.segments = 3
    if parent: o.parent = parent
    return o


def cyl(name, loc, r, depth, material, rot=(0, 0, 0), parent=None, verts=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.data.materials.append(material)
    if parent: o.parent = parent
    return o


def blob(name, loc, scale, material, parent=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.0, location=loc)
    o = bpy.context.object; o.name = name; o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(material)
    if parent: o.parent = parent
    return o


# ---------------------------------------------------------------- scene
def build_scene():
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SPP
    sc.cycles.use_adaptive_sampling = False
    sc.cycles.seed = 0
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
    sc.render.resolution_percentage = PCT
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "ACES 1.3"
    sc.render.image_settings.file_format = "PNG"
    # world: saturated sky gradient (blue -> warm horizon)
    w = bpy.data.worlds.new("sky"); sc.world = w; w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    grad = nt.nodes.new("ShaderNodeTexGradient"); grad.gradient_type = "LINEAR"
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (math.radians(90), 0, 0)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.42
    ramp.color_ramp.elements[0].color = (1.0, 0.55, 0.22, 1)
    ramp.color_ramp.elements[1].position = 0.58
    ramp.color_ramp.elements[1].color = (0.10, 0.35, 0.95, 1)
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], grad.inputs["Vector"])
    nt.links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 0.85
    # one key sun, low and warm: long shadows
    bpy.ops.object.light_add(type="SUN", location=(30, -20, 26))
    sun = bpy.context.object; sun.name = "sun"
    sun.rotation_euler = (math.radians(58), math.radians(-24), math.radians(18))
    sun.data.energy = 3.2; sun.data.color = (1.0, 0.82, 0.62)
    sun.data.angle = 0.6
    # soft bounce fill (no shadows)
    bpy.ops.object.light_add(type="SUN", location=(-25, 30, 40))
    fill = bpy.context.object; fill.name = "fill"
    fill.rotation_euler = (math.radians(70), 0, math.radians(-160))
    fill.data.energy = 0.5; fill.data.color = (0.75, 0.85, 1.0)

    # ground: sand everywhere
    g = box("sand", (0, 40, -0.06), (160, 320, 0.06), SAND)
    g.data.materials[0] = SAND
    # road
    box("road", (0, 40, 0.0), (4.5, 320, 0.05), ASPHALT)
    # centre dashes
    for i, y in enumerate(range(-260, 341, 9)):
        if abs(y - 60) < 4:  # the tree zone: dashes stop (it sits ON the road edge)
            continue
        box("dash%d" % i, (0, y, 0.06), (0.16, 1.7, 0.012), LINE)
    # rocks + dunes, deterministic scatter
    import random
    rng = random.Random(42)
    for i in range(46):
        x = rng.choice([-1, 1]) * rng.uniform(9, 60)
        y = rng.uniform(-240, 320)
        s = rng.uniform(0.5, 2.6)
        blob("rock%d" % i, (x, y, s * 0.3), (s, s * 0.8, s * 0.55), ROCK if i % 3 else SAND2)
    for i, (x, y, s) in enumerate([(-120, 260, 60), (130, 300, 74), (-110, -240, 55), (120, -280, 66)]):
        blob("dune%d" % i, (x, y, -2), (s, s * 0.7, s * 0.28), SAND2)

    # ---------------- the tree (the fixation target)
    tree = bpy.data.objects.new("tree", None); sc.collection.objects.link(tree)
    cyl("trunk", (plan.TREE[0], plan.TREE[1], 2.6), 0.42, 5.2, TRUNK, parent=tree)
    cyl("branch1", (plan.TREE[0] - 0.7, plan.TREE[1], 5.2), 0.16, 2.2, TRUNK, rot=(0.7, 0.3, 0), parent=tree)
    cyl("branch2", (plan.TREE[0] + 0.8, plan.TREE[1] + 0.2, 5.4), 0.14, 2.0, TRUNK, rot=(-0.6, -0.4, 0), parent=tree)
    blob("can1", (plan.TREE[0], plan.TREE[1], 7.6), (3.4, 3.2, 2.6), LEAF1, parent=tree)
    blob("can2", (plan.TREE[0] - 2.2, plan.TREE[1] + 0.6, 6.6), (2.3, 2.1, 1.9), LEAF2, parent=tree)
    blob("can3", (plan.TREE[0] + 2.3, plan.TREE[1] - 0.5, 6.8), (2.5, 2.2, 2.0), LEAF3, parent=tree)
    blob("can4", (plan.TREE[0] + 0.3, plan.TREE[1] + 0.3, 9.3), (2.4, 2.3, 1.9), LEAF2, parent=tree)

    # ---------------- the car (red roadster)
    car = bpy.data.objects.new("car", None); sc.collection.objects.link(car)
    box("body", (0, 0, 0.62), (0.92, 2.15, 0.34), CARPAINT, bevel=0.16, parent=car)
    box("nose", (0, 1.95, 0.55), (0.86, 0.55, 0.26), CARPAINT, bevel=0.14, parent=car)
    box("cabin", (0, -0.55, 1.02), (0.84, 0.95, 0.30), CARDARK, bevel=0.10, parent=car)
    box("seat", (0, -0.95, 0.95), (0.62, 0.28, 0.42), SEAT, bevel=0.08, parent=car)
    # windshield frame only (open top: the driver card always reads)
    ws = box("shield", (0, 0.42, 1.28), (0.80, 0.03, 0.34), GLASS, parent=car)
    ws.rotation_euler = (math.radians(-18), 0, 0)
    wheels = {}
    for nm, (x, y) in {"fl": (-0.88, 1.35), "fr": (0.88, 1.35), "rl": (-0.88, -1.35), "rr": (0.88, -1.35)}.items():
        w = cyl("wheel_" + nm, (x, y, 0.42), 0.42, 0.24, TYRE, rot=(0, math.radians(90), 0), parent=car)
        bpy.context.view_layer.objects.active = w
        bpy.ops.object.transform_apply(rotation=True)   # axle now along X; spin = rotation.x
        h = cyl("hub_" + nm, (x * 1.01, y, 0.42), 0.20, 0.26, HUB, rot=(0, math.radians(90), 0), parent=car)
        bpy.context.view_layer.objects.active = h
        bpy.ops.object.transform_apply(rotation=True)
        wheels[nm] = (w, h)
    # steering wheel + column
    bpy.ops.mesh.primitive_torus_add(major_radius=0.30, minor_radius=0.035,
                                     location=(0, 0.18, 1.12), rotation=(math.radians(68), 0, 0))
    swheel = bpy.context.object; swheel.name = "swheel"; swheel.data.materials.append(CARDARK); swheel.parent = car
    cyl("column", (0, 0.02, 1.02), 0.035, 0.42, CARDARK, rot=(math.radians(68), 0, 0), parent=car)
    for nm, x in (("hl_l", -0.55), ("hl_r", 0.55)):
        blob(nm, (x, 2.42, 0.62), (0.16, 0.08, 0.12), LINE, parent=car)

    # ---------------- driver cards (one plane per expression)
    cards = {}
    cdir = os.path.join(OUT, "cards")
    for expr in ("calm", "shock", "locked", "strain", "glance", "lookgap", "relief"):
        p = os.path.join(cdir, "driver_%s.png" % expr)
        img = bpy.data.images.load(p)
        m = bpy.data.materials.new("card_" + expr); m.use_nodes = True
        nt2 = m.node_tree
        bsdf = nt2.nodes["Principled BSDF"]; bsdf.inputs["Alpha"].default_value = 1.0
        tex = nt2.nodes.new("ShaderNodeTexImage"); tex.image = img
        nt2.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        nt2.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
        m.blend_method = "BLEND"
        holder = bpy.data.objects.new("cardh_" + expr, None)
        bpy.context.scene.collection.objects.link(holder)
        holder.location = (0, -0.72, 1.62); holder.parent = car
        bpy.ops.mesh.primitive_plane_add(location=(0, 0, 0), rotation=(math.radians(90), 0, 0))
        pl = bpy.context.object; pl.name = "card_" + expr
        bpy.context.view_layer.objects.active = pl
        bpy.ops.object.transform_apply(rotation=True)   # stands upright, face toward -Y
        pl.scale = (0.62, 1.0, 0.77)   # card is 840x1040 (w x h)
        pl.data.materials.append(m); pl.parent = holder
        cards[expr] = holder

    # dust puffs for the payoff
    puffs = []
    for i in range(7):
        p = blob("puff%d" % i, (0, 0, -10), (0.8, 0.8, 0.6), DUST)
        puffs.append(p)

    cam = bpy.data.cameras.new("cam"); cam.clip_end = 900
    camo = bpy.data.objects.new("cam", cam); sc.collection.objects.link(camo)
    sc.camera = camo
    return sc, car, tree, cards, camo, swheel, wheels, puffs


SC, CAR, TREE_O, CARDS, CAMO, SWHEEL, WHEELS, PUFFS = build_scene()
TREE_POP_F = plan.fr(plan.widx(11))


def setup_frame(f):
    cx, cy, wheel = plan.car_at(f)
    # heading from path slope
    cx2, cy2, _ = plan.car_at(min(f + 6, plan.NFRAMES - 1))
    heading = math.atan2(-(cx2 - cx), (cy2 - cy)) if cy2 != cy else 0.0
    CAR.location = (cx, cy, 0.0)
    CAR.rotation_euler = (0, 0, heading + math.radians(wheel) * 0.10)
    SWHEEL.rotation_euler = (math.radians(68), 0, math.radians(-wheel * 2.6))
    spin = cy * 2.4
    for nm, (w, h) in WHEELS.items():
        w.rotation_euler = (spin, 0, 0)
        h.rotation_euler = (spin, 0, 0)
    # tree: pops in at the sentence beat, tiny overshoot settle
    _, shot = plan.shot_at(f)
    if not shot["tree"]:
        TREE_O.scale = (0.001, 0.001, 0.001)
    else:
        u = min(1.0, max(0.0, (f - TREE_POP_F) / 6.0))
        s = 1.0 + 0.18 * math.sin(u * math.pi) * (1 - u) if u < 1 else 1.0
        TREE_O.scale = (s, s, s)
    # driver card: featured expression, billboard yaw to camera
    expr = shot["card"] or "calm"
    cam_pos, tgt, _ = plan.cam_at(f)
    for k, holder in CARDS.items():
        hide = (k != expr)
        holder.hide_render = hide
        for ch in holder.children:
            ch.hide_render = hide
    active = CARDS[expr]
    dx, dy = cam_pos[0] - cx, cam_pos[1] - cy
    active.rotation_euler = (0, 0, math.atan2(dx, -dy))
    # dust puffs at the gap pass
    for i, p in enumerate(PUFFS):
        pf = 985 + i * 7
        u = (f - pf) / 26.0
        if 0 <= u <= 1:
            p.location = (plan.GAP_X + 0.8 + i * 0.24, plan.TREE[1] - 2 + i * 0.9, 0.5 + u * 0.9)
            s = 0.5 + u * 1.7
            p.scale = (s, s, s * 0.7)
        else:
            p.location = (0, 0, -10)
    # camera
    CAMO.location = cam_pos
    direction = Vector(tgt) - Vector(cam_pos)
    CAMO.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    SC.frame_set(f)


def main():
    os.makedirs(os.path.join(OUT, "frames"), exist_ok=True)
    times = {}
    for f in FRAMES:
        t0 = time.time()
        setup_frame(f)
        SC.render.filepath = os.path.join(OUT, "frames", "f_%04d.png" % f)
        bpy.ops.render.render(write_still=True)
        times[f] = round(time.time() - t0, 2)
        print("FIX frame", f, times[f], "s")
    first = FRAMES[0]
    json.dump({"frames": times, "pct": PCT, "spp": SPP, "view": "ACES 1.3", "device": "CPU",
               "mean": round(sum(times.values()) / len(times), 2)},
              open(os.path.join(OUT, "timing_%04d.json" % first), "w"), indent=1)


if __name__ == "__main__":
    main()
