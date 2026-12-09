"""Driver character cards, drawn in the kit's design language (rick-style-short):
hand-drawn oval head with harmonic wobble, radial skin fill + one shade crescent,
ink #1b1622 outlines, wedge brows, crescent mouth with tooth tiles, clothes clipped
inside the body outline. Rendered as transparent PNG cards (supersampled x2,
Lanczos down) for the Blender sets. Deterministic: pure functions of the spec.

    python3 cards.py <outdir>   -> writes driver_<expr>.png cards
"""
import math, os, sys
from PIL import Image, ImageDraw, ImageFilter

INK = (27, 22, 34, 255)
SKIN_HI = (253, 247, 241, 255)
SKIN_LO = (239, 225, 216, 255)
SHADE = (228, 211, 203, 140)
SHIRT = (14, 122, 134, 255)          # saturated teal (hero)
SHIRT_SHADE = (10, 94, 104, 255)
HAIR = (38, 28, 24, 255)
MOUTH_IN = (31, 26, 44, 255)
TEETH = (251, 248, 240, 255)
TONGUE = (216, 74, 92, 255)
SWEAT = (168, 220, 248, 230)
SS = 2
W, H = 840, 1040                     # final px (head+torso card)


def oval_pts(cx, cy, rx, ry, wob, n=72):
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        r = 1.0 + sum(amp * math.sin(k * a + ph) for k, amp, ph in wob)
        pts.append((cx + rx * r * math.cos(a), cy + ry * r * math.sin(a)))
    return pts


def draw_driver(expr):
    S = SS
    img = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")
    cx = W * S / 2
    ink_w = int(13 * S)

    # ---- body (clothes ARE the body): rounded torso from y=560 down
    body_top = 560 * S
    body = [(cx - 300 * S, H * S), (cx - 300 * S, body_top + 90 * S),
            (cx - 250 * S, body_top), (cx + 250 * S, body_top),
            (cx + 300 * S, body_top + 90 * S), (cx + 300 * S, H * S)]
    d.polygon(body, fill=SHIRT)
    # shirt shade: one side darker (the kit's off-centre back shape idea)
    d.polygon([(cx + 120 * S, H * S), (cx + 250 * S, body_top + 30 * S),
               (cx + 300 * S, body_top + 90 * S), (cx + 300 * S, H * S)], fill=SHIRT_SHADE)
    # collar V
    d.polygon([(cx - 60 * S, body_top + 4 * S), (cx + 60 * S, body_top + 4 * S),
               (cx, body_top + 95 * S)], fill=SKIN_LO)
    d.line([(cx - 60 * S, body_top + 4 * S), (cx, body_top + 95 * S), (cx + 60 * S, body_top + 4 * S)],
           fill=INK, width=int(9 * S))

    # ---- arms: thick sleeves reaching forward-down to the wheel (bottom centre)
    for sgn in (-1, 1):
        sx, sy = cx + sgn * 265 * S, body_top + 120 * S
        ex, ey = cx + sgn * 105 * S, 905 * S
        d.line([(sx, sy), (cx + sgn * 190 * S, 760 * S), (ex, ey)], fill=SHIRT, width=int(118 * S), joint="curve")
        d.line([(sx, sy), (cx + sgn * 190 * S, 760 * S), (ex, ey)], fill=INK, width=int(126 * S), joint="curve")
        d.line([(sx, sy), (cx + sgn * 190 * S, 760 * S), (ex, ey)], fill=SHIRT, width=int(112 * S), joint="curve")
        # hand: skin circle gripping
        d.ellipse([ex - 52 * S, ey - 52 * S, ex + 52 * S, ey + 52 * S], fill=SKIN_LO, outline=INK, width=int(9 * S))

    # ---- neck + head
    d.rectangle([cx - 55 * S, 430 * S, cx + 55 * S, 590 * S], fill=SKIN_LO)
    hcx, hcy, hrx, hry = cx, 300 * S, 218 * S, 232 * S
    head = oval_pts(hcx, hcy, hrx, hry, [(4, 0.028, math.pi), (3, 0.02, math.pi / 2), (5, 0.006, 0.9)])
    d.polygon(head, fill=SKIN_LO)
    # radial highlight: soft lighter blob up-left
    hl = Image.new("RGBA", img.size, (0, 0, 0, 0))
    hd = ImageDraw.Draw(hl)
    hd.ellipse([hcx - 190 * S, hcy - 200 * S, hcx + 90 * S, hcy + 60 * S], fill=SKIN_HI)
    hl = hl.filter(ImageFilter.GaussianBlur(60 * S))
    img.paste(Image.alpha_composite(img, hl), (0, 0))
    d = ImageDraw.Draw(img, "RGBA")
    # shade crescent right side
    sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.ellipse([hcx + 40 * S, hcy - 90 * S, hcx + 230 * S, hcy + 170 * S], fill=SHADE)
    sh = sh.filter(ImageFilter.GaussianBlur(28 * S))
    # clip shade to head
    mask = Image.new("L", img.size, 0)
    md = ImageDraw.Draw(mask)
    md.polygon(head, fill=255)
    img.paste(Image.alpha_composite(img, sh), (0, 0), mask)
    d = ImageDraw.Draw(img, "RGBA")
    d.line(head + [head[0]], fill=INK, width=ink_w, joint="curve")
    # hair: a shallow cap across the top (stays clear of the brows)
    hair = oval_pts(hcx - 6 * S, hcy - 168 * S, 200 * S, 82 * S, [(3, 0.05, 1.0), (5, 0.03, 0.3)])
    d.polygon([(x, min(y, hcy - 108 * S)) for x, y in hair], fill=HAIR)
    d.line(hair + [hair[0]], fill=INK, width=int(10 * S), joint="curve")

    # ---- face per expression
    E = {
        #            eye_open pupil_r look  brow_lift brow_ang mouth
        "calm":   dict(eo=0.85, pr=0.30, look=0.0,  bl=0.25, ba=0.10, mouth="smile"),
        "shock":  dict(eo=1.00, pr=0.34, look=0.0,  bl=1.00, ba=0.55, mouth="o"),
        "locked": dict(eo=1.00, pr=0.38, look=0.0,  bl=0.85, ba=0.30, mouth="flat"),
        "strain": dict(eo=0.80, pr=0.34, look=0.0,  bl=0.45, ba=-0.45, mouth="flat"),
        "glance": dict(eo=0.90, pr=0.32, look=-0.85, bl=0.60, ba=0.35, mouth="flat"),
        "lookgap": dict(eo=0.95, pr=0.32, look=0.9, bl=0.80, ba=0.40, mouth="smile"),
        "relief": dict(eo=0.85, pr=0.30, look=0.35, bl=0.45, ba=0.15, mouth="grin"),
    }[expr]
    ey_y = hcy + 6 * S
    for sgn in (-1, 1):
        ex = hcx + sgn * 82 * S
        ew, eh = 56 * S, int(62 * S * E["eo"])
        # eye white: half-oval under a thick lid line
        d.pieslice([ex - ew, ey_y - eh, ex + ew, ey_y + eh], 0, 180, fill=(255, 255, 255, 255))
        d.pieslice([ex - ew, ey_y - eh, ex + ew, ey_y + eh], 180, 360, fill=(255, 255, 255, 255))
        d.ellipse([ex - ew, ey_y - eh, ex + ew, ey_y + eh], outline=INK, width=int(8 * S))
        pr = E["pr"] * 62 * S
        px = ex + E["look"] * 26 * S
        d.ellipse([px - pr, ey_y - pr, px + pr, ey_y + pr], fill=INK)
        d.ellipse([px - pr * 0.32, ey_y - pr * 0.55, px + pr * 0.05, ey_y - pr * 0.18], fill=(255, 255, 255, 255))
        # lid line, slanted
        d.line([(ex - ew - 6 * S, ey_y - eh + 6 * S), (ex + ew + 6 * S, ey_y - eh - 2 * S)], fill=INK, width=int(11 * S))
        # brow: heavy wedge, thick inner tapering out
        by = ey_y - 108 * S - E["bl"] * 26 * S
        tilt = -sgn * E["ba"] * 26 * S
        brow = [(ex - 62 * S, by + tilt * 0.4), (ex + 58 * S, by - tilt * 0.4),
                (ex + 40 * S, by - tilt * 0.4 + 20 * S), (ex - 48 * S, by + tilt * 0.4 + 24 * S)]
        d.polygon(brow, fill=INK)
    # nose: tiny curve
    d.arc([hcx - 16 * S, hcy + 42 * S, hcx + 26 * S, hcy + 92 * S], 300, 120, fill=INK, width=int(7 * S))
    # mouth
    mx, my = hcx, hcy + 128 * S
    if E["mouth"] == "smile":
        d.arc([mx - 62 * S, my - 34 * S, mx + 62 * S, my + 44 * S], 15, 165, fill=INK, width=int(10 * S))
    elif E["mouth"] == "grin":
        d.pieslice([mx - 70 * S, my - 30 * S, mx + 70 * S, my + 58 * S], 0, 180, fill=MOUTH_IN)
        d.rectangle([mx - 70 * S, my - 6 * S, mx + 70 * S, my + 12 * S], fill=TEETH)
        for i in range(4):
            x0 = mx - 66 * S + i * 34 * S
            d.line([(x0, my - 4 * S), (x0, my + 12 * S)], fill=INK, width=int(4 * S))
        d.arc([mx - 70 * S, my - 30 * S, mx + 70 * S, my + 58 * S], 0, 180, fill=INK, width=int(9 * S))
    elif E["mouth"] == "o":
        d.ellipse([mx - 30 * S, my - 16 * S, mx + 30 * S, my + 34 * S], fill=MOUTH_IN, outline=INK, width=int(8 * S))
        d.ellipse([mx - 22 * S, my + 12 * S, mx + 22 * S, my + 32 * S], fill=TONGUE)
    else:  # flat
        d.line([(mx - 46 * S, my + 8 * S), (mx + 46 * S, my + 2 * S)], fill=INK, width=int(10 * S))
    if expr == "strain":
        for sgn, yy in ((-1, 120), (1, 170)):
            x = hcx + sgn * 205 * S
            d.polygon([(x, yy * S), (x - 16 * S, (yy + 42) * S), (x + 16 * S, (yy + 42) * S)], fill=SWEAT)
            d.ellipse([x - 15 * S, (yy + 30) * S, x + 15 * S, (yy + 58) * S], fill=SWEAT)
    # re-ink body outline over arms/hands edges
    d.line(body + [body[0]], fill=INK, width=ink_w, joint="curve")
    return img.resize((W, H), Image.LANCZOS)


def draw_driver_back():
    """Back of head for chase shots: hair over the whole crown, no face."""
    S = SS
    img = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")
    cx = W * S / 2
    ink_w = int(13 * S)
    body_top = 560 * S
    body = [(cx - 300 * S, H * S), (cx - 300 * S, body_top + 90 * S),
            (cx - 250 * S, body_top), (cx + 250 * S, body_top),
            (cx + 300 * S, body_top + 90 * S), (cx + 300 * S, H * S)]
    d.polygon(body, fill=SHIRT)
    d.polygon([(cx + 120 * S, H * S), (cx + 250 * S, body_top + 30 * S),
               (cx + 300 * S, body_top + 90 * S), (cx + 300 * S, H * S)], fill=SHIRT_SHADE)
    for sgn in (-1, 1):
        sx, sy = cx + sgn * 265 * S, body_top + 120 * S
        ex, ey = cx + sgn * 105 * S, 905 * S
        d.line([(sx, sy), (cx + sgn * 190 * S, 760 * S), (ex, ey)], fill=INK, width=int(126 * S), joint="curve")
        d.line([(sx, sy), (cx + sgn * 190 * S, 760 * S), (ex, ey)], fill=SHIRT, width=int(112 * S), joint="curve")
        d.ellipse([ex - 52 * S, ey - 52 * S, ex + 52 * S, ey + 52 * S], fill=SKIN_LO, outline=INK, width=int(9 * S))
    d.rectangle([cx - 55 * S, 430 * S, cx + 55 * S, 590 * S], fill=SKIN_LO)
    hcx, hcy, hrx, hry = cx, 300 * S, 218 * S, 232 * S
    head = oval_pts(hcx, hcy, hrx, hry, [(4, 0.028, math.pi), (3, 0.02, math.pi / 2), (5, 0.006, 0.9)])
    d.polygon(head, fill=SKIN_LO)
    hair = oval_pts(hcx, hcy - 62 * S, 208 * S, 178 * S, [(3, 0.04, 1.0), (5, 0.03, 0.3)])
    d.polygon(hair, fill=HAIR)
    d.line(head + [head[0]], fill=INK, width=ink_w, joint="curve")
    d.line(body + [body[0]], fill=INK, width=ink_w, joint="curve")
    return img.resize((W, H), Image.LANCZOS)


def main():
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for expr in ("calm", "shock", "locked", "strain", "glance", "lookgap", "relief"):
        p = os.path.join(out, "driver_%s.png" % expr)
        draw_driver(expr).save(p)
        print("card", p)
    p = os.path.join(out, "driver_back.png")
    draw_driver_back().save(p)
    print("card", p)


if __name__ == "__main__":
    main()
