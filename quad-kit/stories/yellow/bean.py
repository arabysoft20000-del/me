"""Bean Cast in Blender: a port of wing-v2/src/engine/beanCast.ts (the channel's own characters) to Cycles geometry.

One soft capsule = head + torso in matte clay, white sphere eyes set into the body with moving pupils and swinging lids,
thick rounded brown brows, a small mouth (curve shapes + a dark open shape for lip sync), stubby capsule arms with round
mitts, short capsule legs, chunky shoes, one saturated colour + one accessory. Real geometry: it takes the set's one key
light and casts real shadows. Units metres, feet at the origin, facing -Y (TS +z), TS (x, y, z) -> Blender (x, -z, y).

    b = Bean("host", dict(body="#e0338f", ...)); b.place(x, y, yaw_deg); b.pose(pose_dict, t_seconds, talk)
"""
import bpy, bmesh, math
import numpy as np
from mathutils import Vector, Matrix, Euler

# ---------------------------------------------------------------- body shape (beanCast.ts)
Y0, Y1, RB, RBV, RT = 0.29, 1.5, 0.3, 0.25, 0.285
YB, YT = Y0 + RBV, Y1 - RT
PIV = Y0 + 0.02
EY, ER, ETH = 1.165, 0.047, 0.3
BY = 1.255
BROW = "#2b1912"; MOUTH = "#2a1510"


def bodyR(y):
    if y <= Y0 or y >= Y1: return 0.0
    if y < YB: d = (YB - y) / RBV; return RB * math.sqrt(max(0.0, 1 - d * d))
    if y > YT: d = (y - YT) / RT; return RT * math.sqrt(max(0.0, 1 - d * d))
    return RB + (RT - RB) * (y - YB) / (YT - YB)


def bodyDR(y, e=0.002): return (bodyR(y + e) - bodyR(y - e)) / (2 * e)


def surf(th, y, off=0.0):
    r = bodyR(y); dr = bodyDR(y); l = math.sqrt(1 + dr * dr); nr = 1 / l; ny = -dr / l
    return Vector((math.sin(th) * (r + off * nr), -math.cos(th) * (r + off * nr), y + off * ny))


def anchor_mat(th, y, off=0.0):
    """local z = outward normal, local y = up along the surface, local x = around (toward +X at the front)"""
    dr = bodyDR(y)
    n = Vector((math.sin(th), -math.cos(th), -dr)).normalized()
    x = Vector((math.cos(th), math.sin(th), 0.0)).normalized()
    yv = n.cross(x).normalized()
    m = Matrix((x, yv, n)).transposed().to_4x4(); m.translation = surf(th, y, off); return m


def lin(h):
    h = h.lstrip("#"); return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1.0,)




def MI(node, ident): return next(s for s in node.inputs if s.identifier == ident)
def MO(node, ident): return next(s for s in node.outputs if s.identifier == ident)

# ---------------------------------------------------------------- materials
_M = {}


def clay(name, col, rough=0.62, sheen=0.25, coat=0.03, bump=0.04, spec=0.35):
    if name in _M: return _M[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    c = lin(col); b.inputs["Base Color"].default_value = c; b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = spec
    hsv = [min(1.0, x * 1.6 + 0.08) for x in c[:3]]
    b.inputs["Sheen Weight"].default_value = sheen; b.inputs["Sheen Tint"].default_value = tuple(hsv) + (1.0,)
    b.inputs["Sheen Roughness"].default_value = 0.55
    b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = 0.45
    if bump:   # Bible 21.2: a fine quiet clay grain
        tc = nt.nodes.new("ShaderNodeTexCoord"); nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 160.0
        nz.inputs["Detail"].default_value = 3.0; nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = 0.002
        nt.links.new(nz.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    _M[name] = m; return m


def stripes_mat(name, c1, c2, width=0.045):
    if name in _M: return _M[name]
    m = clay(name + "_b", c1, bump=0.02); m = m.copy(); m.name = name; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord"); sx = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sx.inputs[0])
    mt = nt.nodes.new("ShaderNodeMath"); mt.operation = "PINGPONG"; mt.inputs[1].default_value = width; nt.links.new(sx.outputs["X"], mt.inputs[0])
    gt = nt.nodes.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = width / 2; nt.links.new(mt.outputs[0], gt.inputs[0])
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; nt.links.new(gt.outputs[0], MI(mx, "Factor_Float"))
    MI(mx, "A_Color").default_value = lin(c1); MI(mx, "B_Color").default_value = lin(c2); nt.links.new(MO(mx, "Result_Color"), b.inputs["Base Color"])
    _M[name] = m; return m


def eye_mat():
    if "bean_eye" in _M: return _M["bean_eye"]
    m = clay("bean_eye", "#fbfaf6", rough=0.38, sheen=0.0, coat=0.25, bump=0.0, spec=0.5); return m


# ---------------------------------------------------------------- mesh helpers
def link(o, coll):
    coll.objects.link(o); return o


def mesh_obj(name, verts, faces, mat, coll, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces)
    if smooth: me.shade_smooth()
    me.materials.append(mat); o = bpy.data.objects.new(name, me); return link(o, coll)


def lathe(name, prof, mat, coll, seg=64):
    """revolve [(r, z)] about the z axis; seam at the back (+Y) so the face stays clean"""
    V = []; Fc = []; n = len(prof)
    for i in range(seg):
        a = 2 * math.pi * i / seg + math.pi / 2       # start at +Y (the back)
        for r, z in prof: V.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1):
            Fc.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    return mesh_obj(name, V, Fc, mat, coll)


def capsule(name, r, L, mat, coll, seg=40, rings=10):
    """capsule along -Z from 0 (top cap centre) to -L (bottom cap centre)"""
    prof = []
    for i in range(rings + 1):
        a = math.pi / 2 - (math.pi / 2) * i / rings; prof.append((max(1e-4, r * math.cos(a)), r * math.sin(a)))
    for i in range(rings + 1):
        a = -(math.pi / 2) * i / rings; prof.append((max(1e-4, r * math.cos(a)), -L + r * math.sin(a)))
    prof = [(p[0], p[1]) for p in prof][::-1]
    return lathe(name, prof, mat, coll, seg)


def sphere(name, r, mat, coll, seg=40, rings=24, theta=math.pi):
    """sphere (or a cap: theta < pi) round +Z"""
    prof = [(max(1e-4, r * math.sin(theta * i / rings)), r * math.cos(theta * i / rings)) for i in range(rings + 1)][::-1]
    return lathe(name, prof, mat, coll, seg)


def curve_tube(name, pts, radius, mat, coll):
    cd = bpy.data.curves.new(name, "CURVE"); cd.dimensions = "3D"; cd.bevel_depth = radius; cd.bevel_resolution = 4
    cd.use_fill_caps = True; sp = cd.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (p[0], p[1], p[2], 1.0)
    cd.materials.append(mat); o = bpy.data.objects.new(name, cd); link(o, coll)
    for e in (pts[0], pts[-1]):   # round end caps
        s = sphere(name + "_cap", radius, mat, coll, seg=16, rings=8); s.parent = o; s.location = e
    return o


def empty(name, coll, parent=None, mat=None):
    e = bpy.data.objects.new(name, None); link(e, coll); e.empty_display_size = 0.05
    if parent: e.parent = parent
    if mat is not None: e.matrix_basis = mat
    return e


# ---------------------------------------------------------------- arm poses [abduct, forward, twist, elbow] per side
ARMS = {
    "down": ((0.13, 0.05, 0, 0.14), (0.13, 0.05, 0, 0.14)),
    "point": ((0.13, 0.05, 0, 0.14), (0.25, 1.42, 0, 0.08)),            # (R, L): L points (toward +X)
    "up": ((2.45, 0.25, 0, 0.45), (2.45, 0.25, 0, 0.45)),
    "hips": ((0.8, -0.1, -1.45, 1.7), (0.8, -0.1, -1.45, 1.7)),
    "wave": ((2.2, 0.2, 0, 0.7), (0.13, 0.05, 0, 0.14)),
    "carry": ((0.22, 1.05, 0, 0.75), (0.22, 1.05, 0, 0.75)),
    "drum": ((0.35, 1.25, 0, 0.7), (0.35, 1.25, 0, 0.7)),
    "shrug": ((0.95, 0.55, 0, 1.25), (0.95, 0.55, 0, 1.25)),
    "chin": ((0.35, 1.2, 0, 1.95), (0.13, 0.05, 0, 0.14)),
    "finger": ((0.3, 1.9, 0, 1.25), (0.13, 0.05, 0, 0.14)),
    "eye": ((0.55, 2.15, 0, 2.05), (0.13, 0.05, 0, 0.14)),
    "lens": ((0.13, 0.05, 0, 0.14), (0.35, 1.55, 0, 0.55)),
}
# the host carries the magnifier in her L hand all through: her 'down' keeps it low at her side
FACES = {   # brow raise (m), brow angle (rad, + inner up), lid 0..1, eye scale, mouth
    "neutral": ((0, 0), (-0.06, -0.06), 0.0, 1.0, "smile"),
    "happy": ((0.012, 0.012), (0.05, 0.05), 0.12, 1.0, "grin"),
    "shocked": ((0.034, 0.034), (0.14, 0.14), 0.0, 1.17, "o"),
    "smug": ((-0.004, 0.012), (-0.12, 0.02), 0.42, 1.0, "smirk"),
    "angry": ((-0.012, -0.012), (-0.5, -0.5), 0.36, 1.0, "frown"),
    "worried": ((0.02, 0.02), (0.38, 0.38), 0.1, 1.0, "flat"),
}


def _arm_rot(side, a):
    abd, fwd, tw, elb = a
    return Euler((-fwd, 0.0, 0.0)).to_matrix() @ Euler((0.0, -side * abd, 0.0)).to_matrix() @ Euler((0.0, 0.0, side * tw)).to_matrix(), elb


class Bean:
    def __init__(self, name, spec, coll):
        self.name = name; self.spec = spec; self.coll = coll; self.scale = spec.get("scale", 1.0)
        body = clay("bean_body_" + name, spec["body"]); self.body_mat = body
        self.root = empty(name + "_root", coll)
        self.pivot = empty(name + "_pivot", coll, self.root); self.pivot.location = (0, 0, PIV)
        self.inner = empty(name + "_inner", coll, self.pivot); self.inner.location = (0, 0, -PIV)
        I = self.inner
        # the bean
        prof = []
        N = 24
        for i in range(N + 1):
            a = -math.pi / 2 + (i / N) * (math.pi / 2); prof.append((max(1e-4, RB * math.cos(a)), YB + RBV * math.sin(a)))
        for i in range(1, 16):
            y = YB + (YT - YB) * i / 16; prof.append((bodyR(y), y))
        for i in range(N + 1):
            a = (i / N) * (math.pi / 2); prof.append((max(1e-4, RT * math.cos(a)), YT + RT * math.sin(a)))
        b = lathe(name + "_body", prof, body, coll, seg=96); b.parent = I
        # eyes
        em = eye_mat(); pm = clay("bean_pupil", "#1c120e", rough=0.3, sheen=0, coat=0.3, bump=0)
        wm = bpy.data.materials.get("bean_catch") or clay("bean_catch", "#ffffff", rough=0.2, sheen=0, bump=0)
        self.eyes = []
        for side in (-1, 1):
            a = empty("%s_eyeA%d" % (name, side), coll, I, anchor_mat(side * ETH, EY))
            piv = empty("%s_eyeP%d" % (name, side), coll, a); piv.location = (0, 0, -0.32 * ER)
            ball = empty("%s_eyeB%d" % (name, side), coll, piv)
            s = sphere("%s_eye%d" % (name, side), ER, em, coll, seg=40, rings=20); s.parent = ball
            pu = sphere("%s_pupil%d" % (name, side), ER * 0.62, pm, coll, seg=32, rings=12); pu.parent = ball
            pu.scale = (1, 1, 0.32); pu.location = (0, 0, ER * 0.80)
            cl = sphere("%s_catch%d" % (name, side), ER * 0.13, wm, coll, seg=12, rings=8); cl.parent = ball
            cl.location = (-ER * 0.22, ER * 0.25, ER * 0.99); cl.visible_shadow = False
            lidp = empty("%s_lidP%d" % (name, side), coll, piv)
            lid = sphere("%s_lid%d" % (name, side), ER * 1.07, body, coll, seg=40, rings=12, theta=math.pi / 2)
            lid.parent = lidp; lid.rotation_euler = (-math.pi / 2, 0, 0)      # dome pole -> local +Y (up)
            self.eyes.append(dict(a=a, piv=piv, ball=ball, lidp=lidp, side=side))
        # brows: thick rounded tubes hugging the head
        bm = clay("bean_brow", BROW, rough=0.55, bump=0.0)
        self.brows = []
        rr = bodyR(BY)
        for side in (-1, 1):
            a = empty("%s_browA%d" % (name, side), coll, I, anchor_mat(side * 0.31, BY))
            g = empty("%s_browG%d" % (name, side), coll, a)
            pts = []
            for i in range(13):
                u = i / 12 - 0.5; x = u * 0.115; pts.append((x, 0.014 * (1 - 4 * u * u), -(x * x) / (2 * rr) + 0.006))
            t = curve_tube("%s_brow%d" % (name, side), pts, 0.02, bm, coll); t.parent = g
            self.brows.append(dict(g=g, side=side))
        # mouths
        mm = clay("bean_mouth", MOUTH, rough=0.5, sheen=0.1, bump=0)
        self.mouthA = empty(name + "_mouthA", coll, I, anchor_mat(0, 1.075))
        rM = bodyR(1.075)

        def curve_m(nm, w, bend, skew=0.0, thick=0.0085):
            pts = []
            for i in range(11):
                u = i / 10 - 0.5; x = u * w; pts.append((x, bend * 4 * u * u - bend + skew * u, -(x * x) / (2 * rM) + 0.003))
            t = curve_tube(name + "_m_" + nm, pts, thick, mm, coll); t.parent = self.mouthA; return t
        self.mouths = dict(smile=curve_m("smile", 0.062, 0.011), grin=curve_m("grin", 0.08, 0.02, 0, 0.0095),
                           frown=curve_m("frown", 0.058, -0.01), flat=curve_m("flat", 0.05, 0.0),
                           smirk=curve_m("smirk", 0.058, 0.004, 0.02))
        dk = clay("bean_mouth_in", "#3a0d0f", rough=0.6, sheen=0, bump=0)
        o = sphere(name + "_m_open", 1.0, dk, coll, seg=32, rings=16); o.parent = self.mouthA; o.location = (0, -0.01, -0.004)
        self.mouth_open = o
        # arms: capsules from the shoulder, an elbow, a round mitt
        AR = 0.05; self.arm = {}
        for key, s in (("L", 1), ("R", -1)):
            sh = empty("%s_sh%s" % (name, key), coll, I); sh.location = surf(s * math.pi / 2, 0.85, -0.012)
            sp = sphere("%s_shs%s" % (name, key), AR * 1.12, body, coll, seg=32, rings=16); sp.parent = sh
            up = capsule("%s_up%s" % (name, key), AR, 0.17, body, coll); up.parent = sh
            el = empty("%s_el%s" % (name, key), coll, sh); el.location = (0, 0, -0.17)
            lo = capsule("%s_lo%s" % (name, key), AR * 0.98, 0.15, body, coll); lo.parent = el
            mt = sphere("%s_mitt%s" % (name, key), AR * 1.18, body, coll, seg=32, rings=16); mt.parent = el
            mt.location = (0, 0, -0.17); mt.scale = (1.0, 0.92, 1.15)
            hand = empty("%s_hand%s" % (name, key), coll, el); hand.location = (0, 0, -0.19)
            self.arm[key] = dict(sh=sh, el=el, hand=hand, side=s)
        # legs + chunky shoes
        shoe = clay("bean_shoe_" + name, spec["shoe"], rough=0.45 if spec["shoes"] == "oxfords" else 0.7, coat=0.2 if spec["shoes"] == "oxfords" else 0.02, bump=0.02)
        for s in (1, -1):
            hip = empty("%s_hip%d" % (name, s), coll, self.root); hip.location = (s * 0.115, 0, 0.36)
            lg = capsule("%s_leg%d" % (name, s), 0.062, 0.22, body, coll); lg.parent = hip; lg.location = (0, 0, -0.062)
            sh_ = sphere("%s_shoe%d" % (name, s), 1.0, shoe, coll, seg=32, rings=16); sh_.parent = hip
            sh_.scale = (0.092, 0.145 if spec["shoes"] == "boots" else 0.135, 0.07); sh_.location = (s * 0.008, -0.035, -0.36 + 0.066)
            if spec["shoes"] == "boots":
                cuff = capsule("%s_cuff%d" % (name, s), 0.07, 0.05, shoe, coll); cuff.parent = hip; cuff.location = (s * 0.006, 0, -0.24)
        getattr(self, "_" + spec["outfit"])(spec.get("accent"))
        self.root.scale = (self.scale,) * 3
        self.objs = [o for o in coll.objects if o.name.startswith(name + "_")]
        self.phase = (sum(map(ord, name)) % 97) / 97.0 * 6.28   # deterministic across runners
        self._blinks = self._blink_times(spec.get("seed", 1))

    # ------------------------------------------------ accessories
    def _bow(self, acc):
        m = clay("bean_bow_" + self.name, acc or "#ffd23a", rough=0.5, coat=0.08)
        a = empty(self.name + "_bowA", self.coll, self.inner, anchor_mat(0.62, 1.40))
        k = sphere(self.name + "_bowK", 0.038, m, self.coll, seg=24, rings=12); k.parent = a; k.location = (0, 0, 0.02)
        for s in (-1, 1):
            l = sphere(self.name + "_bowL%d" % s, 1.0, m, self.coll, seg=32, rings=16); l.parent = a
            l.scale = (0.085, 0.055, 0.035); l.location = (s * 0.085, 0.0, 0.018); l.rotation_euler = (0, 0, s * 0.25)

    def _apron(self, acc):
        m = stripes_mat("bean_apron_" + self.name, acc or "#c8402f", "#f2ead8", 0.05)
        V = []; Fc = []; nu, nv = 20, 14
        for j in range(nv + 1):
            y = 0.36 + (0.98 - 0.36) * j / nv
            half = 0.72 if y < 0.78 else 0.72 - (y - 0.78) * 1.3
            for i in range(nu + 1):
                th = -half + 2 * half * i / nu; V.append(tuple(surf(th, y, 0.008)))
        for j in range(nv):
            for i in range(nu): a = j * (nu + 1) + i; Fc.append((a, a + 1, a + nu + 2, a + nu + 1))
        o = mesh_obj(self.name + "_apron", V, Fc, m, self.coll); o.parent = self.inner
        mod = o.modifiers.new("th", "SOLIDIFY"); mod.thickness = 0.006
        st = clay("bean_strap", "#f2ead8", bump=0)
        pts = [tuple(surf(th, 1.0 + 0.2 * math.cos(th * 2), 0.01)) for th in [x * 0.12 - 0.9 for x in range(16)]]
        t = curve_tube(self.name + "_strap", pts, 0.008, st, self.coll); t.parent = self.inner

    def _toolbelt(self, acc):
        lm = clay("bean_leather", "#5a3a22", rough=0.55, coat=0.05)
        pts = [tuple(surf(2 * math.pi * i / 48, 0.56, 0.012)) for i in range(49)]
        t = curve_tube(self.name + "_belt", pts, 0.022, lm, self.coll); t.parent = self.inner
        bk = clay("bean_buckle", "#c9a040", rough=0.3, coat=0.3)
        b = sphere(self.name + "_buckle", 1.0, bk, self.coll, seg=16, rings=8); b.parent = self.inner
        b.location = surf(0, 0.56, 0.035); b.scale = (0.035, 0.012, 0.03)
        for th in (-0.9, 0.85, 1.35):
            p = sphere(self.name + "_pouch%.1f" % th, 1.0, lm, self.coll, seg=16, rings=10); p.parent = self.inner
            p.location = surf(th, 0.5, 0.04); p.scale = (0.05, 0.035, 0.06)
        mt = clay("bean_tool", "#9aa0a8", rough=0.3, coat=0.4)
        w = capsule(self.name + "_wrench", 0.012, 0.14, mt, self.coll, seg=12, rings=4); w.parent = self.inner
        w.location = surf(1.35, 0.62, 0.05); w.rotation_euler = (0.15, 0.2, 0)

    def _tie(self, acc):
        m = clay("bean_tie_" + self.name, acc or "#2a4fb0", rough=0.45, coat=0.1)
        V = []; Fc = []
        for j in range(13):
            y = 0.98 - 0.44 * j / 12; w = 0.022 + 0.03 * (j / 12) if j < 11 else 0.052 * (12 - j) / 2
            for i in range(5):
                x = -w + 2 * w * i / 4; r = bodyR(y); V.append(tuple(surf(x / max(r, 0.05), y, 0.008)))
        for j in range(12):
            for i in range(4): a = j * 5 + i; Fc.append((a, a + 1, a + 6, a + 5))
        o = mesh_obj(self.name + "_tie", V, Fc, m, self.coll); o.parent = self.inner
        mod = o.modifiers.new("th", "SOLIDIFY"); mod.thickness = 0.008
        k = sphere(self.name + "_knot", 1.0, m, self.coll, seg=16, rings=8); k.parent = self.inner
        k.location = surf(0, 1.0, 0.018); k.scale = (0.03, 0.02, 0.026)

    def _none(self, acc): pass

    # ------------------------------------------------ idle layer
    def _blink_times(self, seed):
        import random
        r = random.Random(seed); t = r.uniform(0.5, 2.0); out = []
        while t < 80: out.append(t); t += r.uniform(2.0, 4.6)
        return out

    def blink(self, t):
        for b in self._blinks:
            d = (t - b) * 30.0
            if 0 <= d < 7: return 1.0 - abs(d - 3) / 3.5 if d != 3 else 1.0
        return 0.0

    def hide(self, h):
        for o in self.objs:
            if o.hide_render != h: o.hide_render = h

    def place(self, x, y, yaw):
        self.root.location = (x, y, 0.0); self.base_yaw = math.radians(yaw)

    # ------------------------------------------------ draw one frame
    def pose(self, P, t, talk=0.0):
        ph = self.phase
        breath = 1.0 + 0.012 * math.sin(2 * math.pi * t / 3.1 + ph)
        sway = 0.022 * math.sin(2 * math.pi * t / 4.1 + ph) + 0.01 * math.sin(2 * math.pi * t / 2.7 + 2 * ph)
        drift = 0.012 * math.sin(2 * math.pi * t / 5.3 + ph)
        sq = P.get("squash", 1.0) * breath
        self.root.rotation_euler = (0, 0, self.base_yaw + math.radians(P.get("turn", 0.0)) + drift)
        self.pivot.location = (0, 0, PIV + P.get("hop", 0.0))
        self.pivot.rotation_euler = (P.get("lean", 0.0) + 0.012 * math.sin(2 * math.pi * t / 3.7 + ph), sway, 0)
        self.pivot.scale = (1 / math.sqrt(sq), 1 / math.sqrt(sq), sq)
        # arms (blend between two named poses)
        a0 = ARMS[P.get("armsFrom", P["arms"])]; a1 = ARMS[P["arms"]]; k = P.get("armsK", 1.0)
        for idx, key in ((0, "R"), (1, "L")):
            A = self.arm[key]; s = A["side"]
            v = [a0[idx][i] + (a1[idx][i] - a0[idx][i]) * k for i in range(4)]
            v[0] += 0.04 * math.sin(2 * math.pi * t / 3.3 + ph + idx)        # overlap: arms keep breathing
            R, elb = _arm_rot(s, v)
            A["sh"].rotation_mode = "QUATERNION"; A["sh"].rotation_quaternion = R.to_quaternion()
            A["el"].rotation_euler = (-elb, 0, 0)
        # face
        fc = FACES[P.get("expr", "neutral")]
        lx, ly = P.get("look", (0.0, 0.0))
        dart = 0.06 * math.sin(2 * math.pi * t / 1.9 + ph) * (1 if int(t * 0.7 + ph) % 2 else -1)
        bl = self.blink(t)
        for e in self.eyes:
            e["ball"].rotation_euler = (-0.42 * ly, 0.45 * (lx + dart * 0.3), 0)
            e["piv"].scale = (fc[3],) * 3
            c = min(1.0, fc[2] + bl * (1.0 - fc[2]))
            e["lidp"].rotation_euler = (math.radians(-35.0 + 125.0 * c) - math.pi / 2 + math.pi / 2, 0, 0)
        for i, b in enumerate(self.brows):
            j = 0 if b["side"] < 0 else 1
            b["g"].location = (0, fc[0][j] + (0.012 if bl > 0.5 else 0.0) * 0, 0)
            b["g"].rotation_euler = (0, 0, -b["side"] * fc[1][j])
        mshape = fc[4]
        op = talk
        if mshape == "o": op = max(op, 0.55)
        for nm, o in self.mouths.items():
            h = not (nm == mshape and op <= 0.05)
            if o.hide_render != h: o.hide_render = h
            for c in o.children:
                if c.hide_render != h: c.hide_render = h
        mo = self.mouth_open
        if op > 0.05:
            wide = 0.026 + 0.016 * op if mshape != "o" else 0.024
            mo.scale = (wide, 0.008 + 0.03 * op, 0.012); mo.hide_render = False
        else:
            mo.hide_render = True

    def hand(self, key): return self.arm[key]["hand"]
