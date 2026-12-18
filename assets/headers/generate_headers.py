"""Generates the animated README and CONTRIBUTING banners for MEMORA.

Usage: python3 assets/headers/generate_headers.py   (requires Pillow and numpy)
Fonts: Inter and DejaVu Sans Mono are used if installed; otherwise Pillow's default font is used.
"""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, S = 1200, 300, 2          # output size, supersampling factor
N, DUR = 40, 70                 # frames, ms per frame (2.8 s loop)
BG = (11, 12, 16); VIOLET = (109, 99, 232); LILAC = (180, 171, 255); CYAN = (88, 214, 223); INK = (236, 236, 244); PANEL = (22, 24, 34)
OUT = os.path.dirname(os.path.abspath(__file__))

def font(name, size, mono=False):
    paths = ([f"/usr/share/fonts/truetype/dejavu/{name}"] if mono else [f"/usr/share/fonts/opentype/inter/{name}", f"/usr/share/fonts/truetype/inter/{name}"])
    for p in paths:
        if os.path.exists(p): return ImageFont.truetype(p, int(size * S))
    return ImageFont.load_default()

def s(v): return int(round(v * S))
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(x): x = clamp(x); return x * x * (3 - 2 * x)

def text_mask(text, fnt, tracking=0.0):
    adv = [fnt.getlength(c) + tracking * S for c in text]
    w = int(sum(adv)) + s(8); h = int(fnt.size * 1.5)
    m = Image.new("L", (w, h), 0); d = ImageDraw.Draw(m); x = 0
    for c, a in zip(text, adv): d.text((x + s(2), s(2)), c, font=fnt, fill=255); x += a
    return m.crop(m.getbbox() or (0, 0, 1, 1))

def gradient_text(mask, shine):
    w, h = mask.size; xs = np.linspace(0, 1, w)[None, :, None]
    a = np.array(VIOLET, float)[None, None, :]; b = np.array(CYAN, float)[None, None, :]
    base = a + (b - a) * xs; base = np.repeat(base, h, axis=0)
    cx = -0.25 + 1.5 * shine; band = np.exp(-(((xs - cx) / 0.12) ** 2)); base = base + (255 - base) * 0.55 * band
    rgba = np.dstack([base.clip(0, 255).astype(np.uint8), np.array(mask)]); return Image.fromarray(rgba, "RGBA")

def static_bg(accent_left, accent_right):
    img = Image.new("RGBA", (W * S, H * S), BG + (255,))
    glow = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(glow)
    d.ellipse([s(accent_left[0] - 330), s(accent_left[1] - 200), s(accent_left[0] + 330), s(accent_left[1] + 200)], fill=VIOLET + (46,))
    d.ellipse([s(accent_right[0] - 300), s(accent_right[1] - 190), s(accent_right[0] + 300), s(accent_right[1] + 190)], fill=CYAN + (30,))
    img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(s(70))))
    g = ImageDraw.Draw(img)
    for gx in range(30, W, 40):          # faint dot grid
        for gy in range(25, H, 40): g.ellipse([s(gx) - 2, s(gy) - 2, s(gx) + 2, s(gy) + 2], fill=(255, 255, 255, 14))
    g.rounded_rectangle([s(1), s(1), s(W - 2), s(H - 2)], radius=s(18), outline=VIOLET + (90,), width=s(2))
    return img

def pill(layer, xy, label, color):
    d = ImageDraw.Draw(layer); f = font("Inter-SemiBold.otf", 12); m = text_mask(label, f, 2.4)
    x, y = xy; w, h = m.size + (0, 0) if False else m.size
    d.rounded_rectangle([s(x), s(y), s(x) + w + s(22), s(y) + h + s(14)], radius=s(14), outline=color + (150,), fill=color + (24,), width=s(1))
    layer.paste(Image.new("RGBA", m.size, color + (255,)), (s(x) + s(11), s(y) + s(7)), m)

def star(d, cx, cy, r, a, color=INK):
    if a <= 0.02: return
    c = color + (int(255 * a),); k = r * 0.22
    d.polygon([(cx, cy - r), (cx + k, cy - k), (cx + r, cy), (cx + k, cy + k), (cx, cy + r), (cx - k, cy + k), (cx - r, cy), (cx - k, cy - k)], fill=c)

def paste_text(img, mask, xy, color=INK, alpha=1.0):
    if alpha <= 0: return
    m = mask.point(lambda v: int(v * alpha)); img.paste(Image.new("RGBA", mask.size, color + (255,)), (s(xy[0]), s(xy[1])), m)

# ---------------------------------------------------------------- README
def card_face(w, h, back):
    f = Image.new("RGBA", (s(w), s(h)), (0, 0, 0, 0)); d = ImageDraw.Draw(f)
    d.rounded_rectangle([0, 0, s(w) - 1, s(h) - 1], radius=s(14), fill=PANEL + (255,), outline=(CYAN if back else VIOLET) + (255,), width=s(2))
    if not back:
        m = text_mask("?", font("Inter-Bold.otf", 54)); f.paste(Image.new("RGBA", m.size, LILAC + (255,)), ((s(w) - m.size[0]) // 2, s(18)), m)
        for i, wd in enumerate((70, 52)): d.rounded_rectangle([(s(w) - s(wd)) // 2, s(92 + i * 14), (s(w) + s(wd)) // 2, s(98 + i * 14)], radius=s(3), fill=(255, 255, 255, 38))
    else:
        pts = [(w * .30, h * .36), (w * .45, h * .50), (w * .72, h * .22)]
        d.line([(s(x), s(y)) for x, y in pts], fill=CYAN + (255,), width=s(7), joint="curve")
        for i, wd in enumerate((74, 50)): d.rounded_rectangle([(s(w) - s(wd)) // 2, s(92 + i * 14), (s(w) + s(wd)) // 2, s(98 + i * 14)], radius=s(3), fill=(255, 255, 255, 38))
    return f

def readme_frame(bg, t, fx):
    img = bg.copy(); layer = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    # floating documents
    for i, (x, off) in enumerate([(640, 0.0), (735, 0.33), (1150, 0.66), (1105, 0.5)]):
        p = (t + off) % 1; y = 270 - p * 250; a = math.sin(math.pi * p) * 0.55; sway = math.sin(2 * math.pi * (t + off)) * 6
        X, Y = x + sway, y; col = (VIOLET if i % 2 == 0 else CYAN) + (int(255 * a),)
        d.rounded_rectangle([s(X), s(Y), s(X + 26), s(Y + 34)], radius=s(4), outline=col, width=s(2))
        for k in range(3): d.line([s(X + 5), s(Y + 10 + k * 7), s(X + 21 - (k == 2) * 8), s(Y + 10 + k * 7)], fill=col, width=s(2))
    # sparkles (integer frequencies keep the loop seamless)
    for i, (x, y, k, off, r) in enumerate([(610, 60, 2, 0.0, 7), (1160, 40, 1, .3, 6), (1010, 262, 2, .6, 6), (860, 36, 1, .15, 5), (1120, 250, 1, .8, 7)]):
        star(d, s(x), s(y), s(r), 0.15 + 0.85 * (0.5 + 0.5 * math.sin(2 * math.pi * (t * k + off))))
    # flashcard stack
    cx, cy = 930, 150 + math.sin(2 * math.pi * t) * 5
    for dx, dy, al in [(-26, 20, 120), (-13, 10, 190)]:
        d.rounded_rectangle([s(cx + dx - 80), s(cy + dy - 62), s(cx + dx + 80), s(cy + dy + 62)], radius=s(14), fill=(18, 19, 27, al), outline=VIOLET + (int(al * .6),), width=s(2))
    theta = math.pi * ease((t - 0.10) / 0.25) - math.pi * ease((t - 0.60) / 0.25)
    sx = abs(math.cos(theta)); back = theta > math.pi / 2
    if sx > 0.04:
        face = fx["back" if back else "front"]; w2 = max(2, int(face.size[0] * sx)); face = face.resize((w2, face.size[1]), Image.LANCZOS)
        layer.paste(face, (s(cx) - w2 // 2, s(cy) - face.size[1] // 2), face)
    img = Image.alpha_composite(img, layer)
    # title + tagline
    paste_text(img, Image.new("L", (1, 1)), (0, 0), alpha=0)
    img.alpha_composite(gradient_text(fx["title"], t), (s(66), s(84)))
    paste_text(img, fx["tag"], (70, 214), INK, 0.88)
    # spaced-repetition dots
    d = ImageDraw.Draw(img, "RGBA"); xs = [70, 110, 170, 260, 410]; fade = 1 - ease((t - 0.90) / 0.10)
    for i, x in enumerate(xs):
        lit = ease((t - (0.08 + i * 0.15)) / 0.06) * fade; r = 6 + 2 * math.sin(math.pi * clamp((t - (0.08 + i * .15)) / .15)) * lit
        d.ellipse([s(x - r), s(256 - r), s(x + r), s(256 + r)], fill=(CYAN + (int(255 * lit),)) if lit > 0 else None, outline=INK + (70,), width=s(1.5))
    layer2 = Image.new("RGBA", img.size, (0, 0, 0, 0)); pill(layer2, (70, 40), "AI-POWERED LEARNING PLATFORM", LILAC)
    return Image.alpha_composite(img, layer2)

# ---------------------------------------------------------------- CONTRIBUTING
NODES = [(1015, 150, 15), (930, 66, 8), (1100, 58, 9), (1148, 150, 8), (1092, 242, 10), (950, 236, 9), (904, 150, 7)]
EDGES = [(0, 1), (0, 2), (0, 3), (0, 4), (0, 5), (0, 6), (1, 2), (3, 4), (5, 6), (6, 1)]

def contrib_frame(bg, t, fx):
    img = bg.copy(); layer = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    for gi, (x, y, k, off, g) in enumerate([(640, 52, 1, 0.0, "</>"), (790, 262, 1, .4, "{ }"), (560, 252, 2, .7, "PR"), (860, 24, 2, .2, "#42")]):
        a = 0.10 + 0.10 * (0.5 + 0.5 * math.sin(2 * math.pi * (t * k + off))); m = fx["glyph"][g]; paste_text(layer, m, (x, y), CYAN, a)
    for i, (a_, b_) in enumerate(EDGES):
        ax, ay, _ = NODES[a_]; bx, by, _ = NODES[b_]; d.line([s(ax), s(ay), s(bx), s(by)], fill=VIOLET + (110,), width=s(1.6))
        p = (t + i * 0.1) % 1; px, py = ax + (bx - ax) * p, ay + (by - ay) * p; al = int(255 * math.sin(math.pi * p))
        d.ellipse([s(px - 3.2), s(py - 3.2), s(px + 3.2), s(py + 3.2)], fill=CYAN + (al,))
    for i, (x, y, r) in enumerate(NODES):
        pulse = 0.5 + 0.5 * math.sin(2 * math.pi * (t + i * 0.14)); gr = r * (1.7 + 0.7 * pulse)
        d.ellipse([s(x - gr), s(y - gr), s(x + gr), s(y + gr)], fill=(VIOLET if i else CYAN) + (int(28 + 30 * pulse),))
        d.ellipse([s(x - r), s(y - r), s(x + r), s(y + r)], fill=PANEL + (255,), outline=(CYAN if i == 0 else LILAC) + (255,), width=s(2))
    m = fx["M"]; layer.paste(Image.new("RGBA", m.size, INK + (255,)), (s(NODES[0][0]) - m.size[0] // 2, s(NODES[0][1]) - m.size[1] // 2), m)
    img = Image.alpha_composite(img, layer)
    img.alpha_composite(gradient_text(fx["title"], t), (s(66), s(92)))
    paste_text(img, fx["tag"], (70, 188), INK, 0.88)
    # terminal line typing
    cmd = "$ git checkout -b feat/your-idea"; n = int(len(cmd) * clamp((t - 0.05) / 0.55))
    d = ImageDraw.Draw(img, "RGBA"); tf = font("DejaVuSansMono.ttf", 17, True)
    d.rounded_rectangle([s(70), s(232), s(70) + int(tf.getlength("$ git checkout -b feat/your-idea")) + s(32), s(268)], radius=s(8), fill=(8, 9, 12, 220), outline=INK + (40,), width=s(1))
    d.text((s(86), s(240)), cmd[:n], font=tf, fill=CYAN + (255,))
    if (t * 4) % 1 < 0.6 and t < 0.97: cw = tf.getlength(cmd[:n]); d.rectangle([s(86) + int(cw) + 2, s(241), s(86) + int(cw) + s(8), s(261)], fill=INK + (200,))
    layer2 = Image.new("RGBA", img.size, (0, 0, 0, 0)); pill(layer2, (70, 40), "OPEN SOURCE  ·  MIT", CYAN)
    return Image.alpha_composite(img, layer2)

# ---------------------------------------------------------------- encode
def save_gif(frames, path):
    small = [f.resize((W, H), Image.LANCZOS).convert("RGB") for f in frames]
    sheet = Image.new("RGB", (W, H * 4)); [sheet.paste(small[i], (0, H * j)) for j, i in enumerate((0, N // 4, N // 2, 3 * N // 4))]
    pal = sheet.quantize(colors=200, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in small]
    q[0].save(path, save_all=True, append_images=q[1:], duration=DUR, loop=0, optimize=True, disposal=1)
    print(f"{os.path.basename(path)}: {os.path.getsize(path)/1024:.0f} KB, {N} frames")

if __name__ == "__main__":
    tag_r = text_mask("Learn smarter. Remember longer.", font("Inter-Medium.otf", 27), 0.4)
    fx = {"title": text_mask("MEMORA", font("Inter-ExtraBold.otf", 112), 6), "tag": tag_r, "front": card_face(160, 124, False), "back": card_face(160, 124, True)}
    bg = static_bg((300, 150), (930, 150)); save_gif([readme_frame(bg, i / N, fx) for i in range(N)], os.path.join(OUT, "memora-readme.gif"))
    fx = {"title": text_mask("CONTRIBUTING TO MEMORA", font("Inter-ExtraBold.otf", 52), 2), "tag": text_mask("Build, improve, and learn together.", font("Inter-Medium.otf", 26), 0.4),
          "M": text_mask("M", font("Inter-ExtraBold.otf", 17)), "glyph": {g: text_mask(g, font("DejaVuSansMono-Bold.ttf", 22, True), 0) for g in ("</>", "{ }", "PR", "#42")}}
    bg = static_bg((330, 150), (1010, 150)); save_gif([contrib_frame(bg, i / N, fx) for i in range(N)], os.path.join(OUT, "memora-contributing.gif"))
