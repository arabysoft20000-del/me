import os
from PIL import Image, ImageDraw, ImageFont

TW, TH, CAP, GUT, TITLE = 360, 640, 64, 8, 46
SRC_W, SRC_H = 1080, 1920
YELLOW, RED, DARK = (255, 215, 0), (192, 57, 43), (40, 40, 40)
FONT_PATHS = ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
              "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]


def _font(size):
    for p in FONT_PATHS:
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            pass
    return ImageFont.load_default()


def _wrap_items(d, items, font, maxw, maxlines):
    """Pack (text, color) items into at most maxlines lines of maxw px."""
    lines, cur, curw = [], [], 0
    for text, col in items:
        piece = ", " + text if cur else text
        w = d.textlength(piece, font=font)
        if cur and curw + w > maxw:
            lines.append(cur)
            if len(lines) == maxlines:
                return lines
            cur, curw, piece = [], 0, text
            w = d.textlength(piece, font=font)
        cur.append((piece, col))
        curw += w
    if cur and len(lines) < maxlines:
        lines.append(cur)
    return lines


def make_sheet(out_dir: str, film: str, passed: bool, frames: list[int],
               new_dir: str, ref_dir: str, tele_new: dict,
               de_rows: list[dict], max_de: float) -> str:
    n = len(frames)
    has_ref = all(os.path.exists(os.path.join(ref_dir, f"f{f:04d}.png")) for f in frames)
    W = n * TW + (n + 1) * GUT
    H = TITLE + GUT + TH + CAP + GUT + ((TH + GUT) if has_ref else 0)
    canvas = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(canvas)
    f24, f18, f15 = _font(24), _font(18), _font(15)

    bar = (31, 157, 85) if passed else (192, 57, 43)
    d.rectangle([0, 0, W, TITLE], fill=bar)
    tag = "PASS" if passed else "FAIL"
    d.text((GUT, TITLE // 2), f"{film} — quality guard — {tag}",
           fill="white", font=f24, anchor="lm")

    def tile_img(path):
        if not os.path.exists(path):
            return Image.new("RGB", (TW, TH), (200, 200, 200))
        return Image.open(path).convert("RGB").resize((TW, TH), Image.LANCZOS)

    def label(x, y, text):
        w = int(d.textlength(text, font=f18)) + 12
        blk = Image.new("RGB", (w, 26))
        canvas.paste(Image.blend(canvas.crop((x, y, x + w, y + 26)), blk, 0.63), (x, y))
        d.text((x + 6, y + 4), text, fill="white", font=f18)

    de_by = {}
    for r in de_rows:
        de_by.setdefault(r["frame"], []).append(r)

    y_new = TITLE + GUT
    cy0 = y_new + TH
    for i, fr in enumerate(frames):
        x = GUT + i * (TW + GUT)
        canvas.paste(tile_img(os.path.join(new_dir, f"f{fr:04d}.png")), (x, y_new))
        beans = (tele_new.get(str(fr)) or {}).get("beans", [])
        for b in beans:
            px = x + b["x"] * TW / SRC_W
            py = y_new + b["y"] * TH / SRC_H
            col = RED if b.get("blockedBy") is not None else YELLOW
            d.ellipse([px - 7, py - 7, px + 7, py + 7], outline=col, width=2)

        d.rectangle([x, cy0, x + TW - 1, cy0 + CAP - 1], fill=(245, 245, 245))
        d.text((x + 4, cy0 + 4), f"f{fr}", fill=DARK, font=f18)
        items = [(f"{r['who']} {r['de']:.1f}", RED if r["de"] > max_de else DARK)
                 for r in de_by.get(fr, [])]
        for li, line in enumerate(_wrap_items(d, items, f15, TW - 8, 2)):
            tx = x + 4
            for piece, col in line:
                d.text((tx, cy0 + 26 + li * 18), piece, fill=col, font=f15)
                tx += d.textlength(piece, font=f15)

    label(GUT + 4, y_new + 4, "NEW")

    if has_ref:
        y_ref = y_new + TH + CAP + GUT
        for i, fr in enumerate(frames):
            x = GUT + i * (TW + GUT)
            canvas.paste(tile_img(os.path.join(ref_dir, f"f{fr:04d}.png")), (x, y_ref))
        label(GUT + 4, y_ref + 4, "REF (bare sets)")

    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "quality_sheet.jpg")
    canvas.save(path, quality=88)
    return path
