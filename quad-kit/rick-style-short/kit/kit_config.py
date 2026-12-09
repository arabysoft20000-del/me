"""Redrawn adaptation of Mr Quad's kit (2026-12-09): one place for the values the channel overrides.

  * KIT_ROOT   : where kit/ lives. Linux/CI default /opt/cartoon-kit (CI symlinks it); env KIT_ROOT overrides.
  * FPS = 30   : the channel renders 30 fps (kit was 24). SRC_FPS = 24 is what every number in the original kit means.
  * F(n)       : convert a 24-fps frame count from the kit's notes/code to 30 fps (x1.25, rounded, >= 1).
  * frame_of(s, t0): section frame for a word time in seconds: round((s - t0) * FPS) + 1   (kit: * 24).
  * VIEW       : tone mapping. AgX is BANNED on the channel (Bible HR-09 / LC-01). Blender 5.3 ships "ACES 1.3" and
                 "ACES 2.0" views; we use "ACES 1.3" (same family as three.js ACESFilmic used by our engine), look "None".
  * RES        : output 1080 x 1920.
  * DEVICE     : "GPU" (default, falls back to CPU when no GPU) or "CPU"; env KIT_DEVICE.
Import from Blender scripts with:  sys.path.insert(0, KIT_ROOT); import kit_config as KC
"""
import os

KIT_ROOT = os.environ.get("KIT_ROOT") or os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(KIT_ROOT, "rick-match", "assets")
FONTS = os.path.join(KIT_ROOT, "fonts")

SRC_FPS = 24
FPS = 30
RES = (1080, 1920)
VIEW = os.environ.get("KIT_VIEW", "ACES 1.3")
VIEW_FALLBACKS = ("ACES 1.3", "ACES 2.0", "Filmic", "Standard")   # never AgX
DEVICE = os.environ.get("KIT_DEVICE", "GPU").upper()


def F(n):
    """24-fps frame count -> 30-fps frame count (x1.25, rounded half up, never below 1)."""
    return max(1, int(n * FPS / SRC_FPS + 0.5))


def frame_of(s, t0=0.0):
    """word start time (s) -> section frame number (1-based) at FPS."""
    return int(round((s - t0) * FPS)) + 1


def apply_view(sc, exposure=None):
    """Set the channel's tone mapping on a scene. Returns the view actually used."""
    vs = sc.view_settings
    items = [i.identifier for i in vs.bl_rna.properties["view_transform"].enum_items]
    for v in (VIEW,) + VIEW_FALLBACKS:
        if v in items and "agx" not in v.lower():
            vs.view_transform = v
            break
    try: vs.look = "None"
    except Exception: pass
    if exposure is not None: vs.exposure = exposure
    if "agx" in vs.view_transform.lower():
        raise RuntimeError("AgX is banned on this channel")
    return vs.view_transform


def apply_device(sc):
    """Cycles device: GPU when one exists (OPTIX/CUDA/HIP/ONEAPI/METAL), else CPU. KIT_DEVICE=CPU forces CPU."""
    import bpy
    sc.render.engine = "CYCLES"
    if DEVICE == "CPU":
        sc.cycles.device = "CPU"; return "CPU"
    try:
        pr = bpy.context.preferences.addons["cycles"].preferences
        for t in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
            try:
                pr.compute_device_type = t; pr.get_devices()
                if any(d.type == t for d in pr.devices):
                    for d in pr.devices: d.use = True
                    sc.cycles.device = "GPU"; return t
            except Exception: pass
    except Exception as e:
        print("gpu", e)
    sc.cycles.device = "CPU"; return "CPU"
