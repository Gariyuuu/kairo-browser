"""Master 1024x1024 render of Kairo's icon: replaces the flat single-color
'K' with a chunkier bubble-letter K that has a gradient fill, a small
friendly face, and an orbit ring (a nod to the app's "Project Orbit" home
surface) for real visual depth instead of a flat glyph on a plain square.

Run: python3 kairo_master.py
Then feed the output into iconutil, same iconset-folder approach as the
other apps in this portfolio.
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SIZE = 1024
SS = 4
CANVAS = SIZE * SS

BG_TOP = (58, 38, 110)      # deep violet
BG_BOTTOM = (18, 14, 40)    # near-black indigo
GLOW = (168, 120, 255)
K_TOP = (196, 150, 255)     # light lavender
K_BOTTOM = (94, 84, 235)    # indigo-blue
K_OUTLINE = (28, 18, 56)
FACE = (28, 18, 56)
BLUSH = (255, 158, 178)
ORBIT = (130, 227, 255)
MOON = (255, 214, 140)
STAR = (255, 255, 255)


def radial_gradient(size, inner, outer):
    y, x = np.ogrid[:size, :size]
    cx = cy = size / 2
    max_r = math.hypot(cx, cy)
    r = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / max_r
    r = np.clip(r, 0, 1)
    channels = []
    for ci, co in zip(inner, outer):
        channels.append((ci + (co - ci) * r).astype(np.uint8))
    return Image.fromarray(np.stack(channels, axis=-1), mode="RGB")


def vertical_gradient(w, h, top, bottom):
    y = np.linspace(0, 1, h).reshape(h, 1)
    channels = []
    for ci, co in zip(top, bottom):
        row = (ci + (co - ci) * y).astype(np.uint8)
        channels.append(np.repeat(row, w, axis=1))
    return Image.fromarray(np.stack(channels, axis=-1), mode="RGB")


def rounded_poly_mask(size, points, radius):
    """Fill a polygon then round its corners via a blur+threshold trick."""
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon(points, fill=255)
    m = m.filter(ImageFilter.MaxFilter(1))
    return m


def star(draw, cx, cy, r, fill):
    pts = []
    for i in range(8):
        ang = math.pi / 4 * i
        rr = r if i % 2 == 0 else r * 0.4
        pts.append((cx + rr * math.cos(ang), cy + rr * math.sin(ang)))
    draw.polygon(pts, fill=fill)


def main():
    img = radial_gradient(CANVAS, BG_TOP, BG_BOTTOM).convert("RGBA")
    draw = ImageDraw.Draw(img, "RGBA")
    cx, cy = CANVAS / 2, CANVAS / 2

    # Soft glow behind the letter.
    glow_layer = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow_layer)
    gr = 0.30 * CANVAS
    gdraw.ellipse([cx - gr, cy - gr, cx + gr, cy + gr], fill=GLOW + (140,))
    glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(radius=CANVAS * 0.05))
    img = Image.alpha_composite(img, glow_layer)
    draw = ImageDraw.Draw(img, "RGBA")

    # Orbit ring + small moon -- nod to "Project Orbit".
    orb_rx, orb_ry = 0.40 * CANVAS, 0.155 * CANVAS
    orbit_layer = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    odraw = ImageDraw.Draw(orbit_layer)
    odraw.ellipse([cx - orb_rx, cy - orb_ry, cx + orb_rx, cy + orb_ry],
                  outline=ORBIT + (200,), width=int(0.011 * CANVAS))
    orbit_layer = orbit_layer.rotate(-18, center=(cx, cy), resample=Image.BICUBIC)
    img = Image.alpha_composite(img, orbit_layer)
    draw = ImageDraw.Draw(img, "RGBA")

    ang = math.radians(-18)
    moon_ex = cx + orb_rx * math.cos(ang)
    moon_ey = cy + orb_ry * math.sin(ang) - 0.0 * CANVAS
    # place moon at the ring's rightmost point after rotation
    t = -0.28
    moon_x = cx + orb_rx * math.cos(t) * math.cos(ang) - orb_ry * math.sin(t) * math.sin(ang)
    moon_y = cy + orb_rx * math.cos(t) * math.sin(ang) + orb_ry * math.sin(t) * math.cos(ang)
    moon_r = 0.026 * CANVAS
    draw.ellipse([moon_x - moon_r - CANVAS * 0.006, moon_y - moon_r - CANVAS * 0.006,
                  moon_x + moon_r + CANVAS * 0.006, moon_y + moon_r + CANVAS * 0.006], fill=K_OUTLINE + (255,))
    draw.ellipse([moon_x - moon_r, moon_y - moon_r, moon_x + moon_r, moon_y + moon_r], fill=MOON + (255,))

    # Sparkle stars.
    star(draw, cx - 0.335 * CANVAS, cy - 0.30 * CANVAS, 0.018 * CANVAS, STAR + (230,))
    star(draw, cx + 0.34 * CANVAS, cy + 0.31 * CANVAS, 0.014 * CANVAS, STAR + (200,))

    # --- Bubble-letter K, built from thick rounded capsule strokes -------
    def capsule(a, b, width, fill):
        w = int(round(width))
        draw.line([a, b], fill=fill, width=w)
        r = w / 2
        for pt in (a, b):
            draw.ellipse([pt[0] - r, pt[1] - r, pt[0] + r, pt[1] + r], fill=fill)

    k_top = cy - 0.235 * CANVAS
    k_bottom = cy + 0.235 * CANVAS
    k_mid = cy
    stem_x = cx - 0.135 * CANVAS
    stroke_w = 0.105 * CANVAS
    outline_w = 0.016 * CANVAS

    stem_a = (stem_x, k_top)
    stem_b = (stem_x, k_bottom)
    arm_up_a = (stem_x + 0.03 * CANVAS, k_mid + 0.02 * CANVAS)
    arm_up_b = (cx + 0.205 * CANVAS, k_top)
    arm_dn_a = (stem_x + 0.03 * CANVAS, k_mid + 0.02 * CANVAS)
    arm_dn_b = (cx + 0.205 * CANVAS, k_bottom)

    # outline pass (drawn wider, underneath)
    for a, b in [(arm_up_a, arm_up_b), (arm_dn_a, arm_dn_b), (stem_a, stem_b)]:
        capsule(a, b, stroke_w + outline_w * 2, K_OUTLINE)

    # gradient fill pass, clipped to a mask of the stroke shape
    fill_mask = Image.new("L", (CANVAS, CANVAS), 0)
    mdraw = ImageDraw.Draw(fill_mask)
    for a, b in [(arm_up_a, arm_up_b), (arm_dn_a, arm_dn_b), (stem_a, stem_b)]:
        w = int(round(stroke_w))
        mdraw.line([a, b], fill=255, width=w)
        r = w / 2
        for pt in (a, b):
            mdraw.ellipse([pt[0] - r, pt[1] - r, pt[0] + r, pt[1] + r], fill=255)
    grad = vertical_gradient(CANVAS, CANVAS, K_TOP, K_BOTTOM).convert("RGBA")
    img.paste(grad, (0, 0), fill_mask)
    draw = ImageDraw.Draw(img, "RGBA")

    # glossy highlight streak on the stem
    hl = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    hdraw = ImageDraw.Draw(hl)
    hdraw.line([(stem_x - stroke_w * 0.18, k_top + 0.02 * CANVAS),
                (stem_x - stroke_w * 0.18, k_mid - 0.05 * CANVAS)],
               fill=(255, 255, 255, 90), width=int(stroke_w * 0.22))
    img = Image.alpha_composite(img, hl)
    draw = ImageDraw.Draw(img, "RGBA")

    # --- Cute face on the stem --------------------------------------------
    eye_r = 0.020 * CANVAS
    eye_cy = k_top + 0.075 * CANVAS
    for dx in (-0.026, 0.026):
        ex = stem_x + dx * CANVAS
        draw.ellipse([ex - eye_r, eye_cy - eye_r, ex + eye_r, eye_cy + eye_r], fill=FACE + (255,))
        gl = eye_r * 0.38
        draw.ellipse([ex - eye_r * 0.5, eye_cy - eye_r * 0.55, ex - eye_r * 0.5 + gl, eye_cy - eye_r * 0.55 + gl],
                     fill=(255, 255, 255, 230))
    blush_w, blush_h = 0.032 * CANVAS, 0.018 * CANVAS
    blush_cy = eye_cy + 0.028 * CANVAS
    for dx in (-0.052, 0.052):
        bx = stem_x + dx * CANVAS
        draw.ellipse([bx - blush_w / 2, blush_cy - blush_h / 2, bx + blush_w / 2, blush_cy + blush_h / 2],
                     fill=BLUSH + (170,))
    mouth_w, mouth_h = 0.038 * CANVAS, 0.016 * CANVAS
    mx0 = stem_x - mouth_w / 2
    my0 = eye_cy + 0.032 * CANVAS
    draw.rounded_rectangle([mx0, my0, mx0 + mouth_w, my0 + mouth_h], radius=mouth_h / 2,
                            fill=FACE + (255,), corners=(False, False, True, True))

    img = img.resize((SIZE, SIZE), Image.LANCZOS)
    out_png = Path("/tmp/kairo_icon_preview.png")
    img.save(out_png)

    out_dir = Path("/tmp/Kairo.iconset")
    out_dir.mkdir(parents=True, exist_ok=True)
    targets = [
        ("icon_16x16.png", 16), ("icon_16x16@2x.png", 32),
        ("icon_32x32.png", 32), ("icon_32x32@2x.png", 64),
        ("icon_128x128.png", 128), ("icon_128x128@2x.png", 256),
        ("icon_256x256.png", 256), ("icon_256x256@2x.png", 512),
        ("icon_512x512.png", 512), ("icon_512x512@2x.png", 1024),
    ]
    for name, px in targets:
        img.resize((px, px), Image.LANCZOS).save(out_dir / name)
    print(f"wrote {out_png} and {out_dir}")


if __name__ == "__main__":
    main()
