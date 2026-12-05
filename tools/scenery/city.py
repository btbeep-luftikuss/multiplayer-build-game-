# The cartoon city skyline behind the field, built from simple shapes and rendered with AssetForge
# (toon shading, ink lines and outline). See tools/scenery/README.md.
#
#   python3 tools/scenery/city.py PATH/TO/assetforge src/assets [width_px=4096]
#
# Writes city-day.webp (the skyline, transparent sky) and city-lights.webp (the same framing, only the
# lit windows, the neon sign and the warning lights, on black: the TV adds it on top at night), and prints
# the numbers for CITY in src/host/scenery.js.
import sys, time, math, json
TOOL, OUT = sys.argv[1], sys.argv[2]
WPX = int(sys.argv[3]) if len(sys.argv) > 3 else 4096
sys.path.insert(0, TOOL)
import numpy as np
from PIL import Image
import forge as F
import forge3d as G
from forge3d import Model, box, rounded_box, cylinder, cone, sphere, lathe, extrude

PASTELS = ["#f7b2c1", "#a8e6cf", "#ffe08a", "#c9b6f2", "#ffc49b", "#a9d6f5", "#fff0d2", "#ff9f8f", "#8fdad3",
           "#d7f08f", "#f5c6ec", "#b8c6ff"]
ROOFS = {"#f7b2c1": "#e0728b", "#a8e6cf": "#4fb98e", "#ffe08a": "#e8a93a", "#c9b6f2": "#8f6fd6", "#ffc49b": "#e9874f",
         "#a9d6f5": "#5a9fd6", "#fff0d2": "#d9b27a", "#ff9f8f": "#d95f52", "#8fdad3": "#3aa39a", "#d7f08f": "#93bf3a",
         "#f5c6ec": "#d07ac0", "#b8c6ff": "#6f82e0"}


class City:
    def __init__(self, lights):
        self.m = Model("city")
        self.lights = lights            # True: the lit-windows pass (everything else black)
        self.rng = np.random.default_rng(7)
        self.nmat = 0

    def mat(self, color, lit=False):
        """a flat toon material; in the lights pass everything but lit windows turns black"""
        self.nmat += 1
        name = f"m{self.nmat}"
        if self.lights:
            if lit:
                self.m.mat(name, "#ffd56b", emissive=("#ffd56b", 1.0), rough=1.0)
            else:
                self.m.mat(name, "#000000", rough=1.0)
        else:
            self.m.mat(name, color, rough=0.9, metal=0.0)
        return name

    def add(self, part, color, lit=False):
        self.m.add(part, self.mat(color, lit))

    def begin(self):
        self.main = getattr(self, "main", None) or self.m
        self.m = Model("b")

    def end(self, x, z, turn=-14):
        self.m.rotate(y=turn, about=(x, 0, z))
        self.main.add(self.m)
        self.m = self.main

    def windows(self, x0, x1, y0, y1, zf, cols=None, w=1.1, h=1.4, gapy=3.0, shape="box", dark=False):
        """a grid of windows on the front face (z = zf) between x0..x1, y0..y1"""
        width = x1 - x0
        n = cols or max(1, int((width - 1.2) // 2.6))
        step = width / n
        rows = max(1, int((y1 - y0) // gapy))
        stepy = (y1 - y0) / rows
        for r in range(rows):
            for c in range(n):
                x = x0 + step * (c + 0.5)
                y = y0 + stepy * (r + 0.5)
                lit = self.rng.random() < 0.42
                if shape == "round":
                    part = cylinder(w * 0.55, 0.3, 16).rotate(x=90).move(x, y, zf + 0.1)
                else:
                    part = rounded_box(w, h, 0.3, 0.12, 2).move(x, y, zf + 0.1)
                self.add(part, "#2e3a66" if dark else "#e9f7ff", lit=lit)

    def block(self, x, w, h, d, z, color, roof="flat", props=(), win="box"):
        self.begin()
        self._block(x, w, h, d, z, color, roof, props, win)
        self.end(x, z)

    def _block(self, x, w, h, d, z, color, roof="flat", props=(), win="box"):
        rc = ROOFS[color]
        self.add(rounded_box(w, h, d, 0.35, 2).move(x, h / 2, z), color)
        self.windows(x - w / 2 + 0.6, x + w / 2 - 0.6, 2.0, h - 1.4, z + d / 2, shape=win)
        top = h
        if roof == "flat":
            self.add(rounded_box(w + 0.6, 0.9, d + 0.6, 0.3, 2).move(x, h + 0.2, z), rc)
            top = h + 0.65
        elif roof == "gable":
            self.add(extrude([(-w / 2 - 0.6, 0), (w / 2 + 0.6, 0), (0, min(w * 0.45, 5.5))], d + 0.6).move(x, h - 0.1, z - (d + 0.6) / 2), rc)
            top = h + min(w * 0.45, 5.5)
        elif roof == "dome":
            self.add(rounded_box(w + 0.6, 0.9, d + 0.6, 0.3, 2).move(x, h + 0.2, z), rc)
            r = min(w, d) * 0.38
            self.add(sphere(r, 24, 12).scale(1, 0.85, 1).move(x, h + 0.6, z), rc)
            self.add(cylinder(0.12, 2.2, 8).move(x, h + 0.6 + r * 0.85 + 1.0, z), "#5b5b6e")
            self.add(sphere(0.35, 10, 8).move(x, h + 0.6 + r * 0.85 + 2.2, z), "#ff4b4b", lit=True)
            top = h + r
        elif roof == "stepped":
            self.add(rounded_box(w + 0.6, 0.9, d + 0.6, 0.3, 2).move(x, h + 0.2, z), rc)
            w2, h2 = w * 0.66, h * 0.22
            self.add(rounded_box(w2, h2, d * 0.7, 0.3, 2).move(x, h + 0.6 + h2 / 2, z), color)
            self.windows(x - w2 / 2 + 0.5, x + w2 / 2 - 0.5, h + 1.4, h + h2 - 0.2, z + d * 0.35, shape=win)
            w3, h3 = w2 * 0.6, h2 * 0.6
            self.add(rounded_box(w3 + 0.5, 0.7, d * 0.55, 0.25, 2).move(x, h + 0.6 + h2 + 0.2, z), rc)
            self.add(rounded_box(w3, h3, d * 0.5, 0.3, 2).move(x, h + 0.9 + h2 + h3 / 2, z), color)
            self.add(cylinder(0.18, 6.0, 8, r_top=0.06).move(x, h + 0.9 + h2 + h3 + 3.0, z), "#5b5b6e")
            self.add(sphere(0.45, 10, 8).move(x, h + 0.9 + h2 + h3 + 6.1, z), "#ff4b4b", lit=True)
            top = h + h2 + h3 + 7
        elif roof == "point":
            self.add(rounded_box(w + 0.6, 0.9, d + 0.6, 0.3, 2).move(x, h + 0.2, z), rc)
            self.add(cone(min(w, d) * 0.5, w * 0.9, 4).rotate(y=45).move(x, h + 0.6 + w * 0.45, z), rc)
            top = h + w
        for kind in props:
            px = x + self.rng.uniform(-w * 0.25, w * 0.25)
            if kind == "tank":                      # a wooden water tower on legs
                for lx in (-0.9, 0.9):
                    self.add(box(0.2, 2.0, 0.2).move(px + lx, top + 1.0, z), "#7a5a3a")
                self.add(cylinder(1.3, 2.2, 16).move(px, top + 3.1, z), "#c98a4b")
                self.add(cone(1.5, 1.2, 16).move(px, top + 4.8, z), "#8a5a33")
            elif kind == "antenna":
                self.add(cylinder(0.1, 4.5, 6).move(px, top + 2.25, z), "#5b5b6e")
                self.add(sphere(0.3, 8, 6).move(px, top + 4.6, z), "#ff4b4b", lit=True)
            elif kind == "ac":
                self.add(rounded_box(1.8, 1.0, 1.4, 0.2, 2).move(px, top + 0.5, z), "#c8ccd8")
            elif kind == "plants":                  # a roof garden
                for k in range(3):
                    self.add(sphere(0.9, 12, 8).move(x - w * 0.3 + k * w * 0.3, top + 0.7, z + d * 0.3), "#5cc46a")

    def billboard(self, x, y, z, text):
        """the company sign: a big CLAW INC. board on legs"""
        import forge_props as P
        SW, SH = 19.0, 6.0
        for lx in (-SW * 0.33, SW * 0.33):
            self.add(box(0.5, 3.0, 0.5).move(x + lx, y + 1.5, z), "#5b5b6e")
        if self.lights:                       # at night only the letters glow, like neon
            self.m.mat("signbg", "#000000", rough=1.0)
            self.m.add(rounded_box(SW + 0.8, SH + 0.8, 0.5, 0.35, 2).move(x, y + 3 + SH / 2, z - 0.1), "signbg")
            self.m.mat("signtx", "#ffffff", tex=P._sign_tex(text, 1024, 320, bg="#000000", fg="#ff9a4a", glow=0.0), unlit=True)
        else:
            self.m.mat("signbg", "#ffd23d", rough=0.9)
            self.m.add(rounded_box(SW + 0.8, SH + 0.8, 0.5, 0.35, 2).move(x, y + 3 + SH / 2, z - 0.1), "signbg")
            self.m.mat("signtx", "#ffffff", tex=P._sign_tex(text, 1024, 320, bg="#ff6b3d", fg="#ffffff", glow=0.0), rough=None)
        face = box(SW, SH, 0.1).move(x, y + 3 + SH / 2, z + 0.25)
        lo, hi = face.bounds()
        for p in face.parts:
            V = p.v[p.f]
            p.uv = np.stack([(V[..., 0] - lo[0]) / (hi[0] - lo[0]), 1 - (V[..., 1] - lo[1]) / (hi[1] - lo[1])], -1)
        self.m.add(face, "signtx")

    def site(self, x, w, h, z):
        self.begin()
        self._site(x, w, h, z)
        self.end(x, z)

    def _site(self, x, w, h, z):
        """a tower going up: orange girders, a few finished floors and a little crane on top"""
        floors = int(h // 3.4)
        done = floors // 2
        self.add(rounded_box(w, done * 3.4, 6, 0.3, 2).move(x, done * 3.4 / 2, z), "#a9d6f5")
        self.windows(x - w / 2 + 0.6, x + w / 2 - 0.6, 2.0, done * 3.4 - 1.0, z + 3)
        for f in range(done, floors + 1):
            self.add(box(w, 0.45, 0.45).move(x, f * 3.4, z + 2.8), "#ff9f1c")
        for c in range(4):
            cx = x - w / 2 + c * w / 3
            self.add(box(0.45, (floors - done) * 3.4, 0.45).move(cx, (done + floors) * 3.4 / 2, z + 2.8), "#ff9f1c")
        top = floors * 3.4
        # crane on the top
        self.add(box(0.6, 9, 0.6).move(x + w * 0.2, top + 4.5, z), "#ffd23d")
        self.add(box(14, 0.5, 0.5).move(x + w * 0.2 + 4, top + 9, z), "#ffd23d")
        self.add(box(1.4, 1.4, 1.4).move(x + w * 0.2, top + 8, z + 0.6), "#ff9f1c")
        self.add(box(0.1, 4, 0.1).move(x + w * 0.2 + 9.5, top + 7, z), "#5b5b6e")
        self.add(rounded_box(1.6, 1.0, 1.0, 0.2, 2).move(x + w * 0.2 + 9.5, top + 4.6, z), "#c06a3a")
        self.add(sphere(0.35, 8, 6).move(x + w * 0.2 + 11, top + 9.6, z), "#ff4b4b", lit=True)


def build(lights):
    c = City(lights)
    r = np.random.default_rng(3)
    # back row: downtown towers (taller), front row: low houses and shops
    rows = [(-14.0, 22, 52, 11), (0.0, 7, 20, 9)]
    for ri, (z, hmin, hmax, dd) in enumerate(rows):
        x = -285.0 + ri * 4
        while x < 200:
            w = float(r.uniform(9, 15) if ri == 0 else r.uniform(8, 13))
            # downtown is tallest near the middle-left of the view, lower at the edges
            mid = math.exp(-((x + 50) / 130) ** 2)
            h = float(hmin + (hmax - hmin) * (0.35 + 0.65 * mid) * r.uniform(0.55, 1.0))
            col = PASTELS[int(r.integers(len(PASTELS)))]
            if ri == 0 and abs(x - (-52)) < 8 and not getattr(c, "sited", False):
                c.sited = True
                c.site(x + w / 2, 14, 46, z)
                x += 14 + 2.5
                continue
            if ri == 0:
                roof = ["flat", "stepped", "dome", "flat", "point", "stepped"][int(r.integers(6))]
            else:
                roof = ["flat", "gable", "gable", "flat"][int(r.integers(4))]
            props = []
            if roof == "flat":
                props = [["tank"], ["antenna"], ["ac", "ac"], ["plants"], ["tank", "ac"]][int(r.integers(5))]
            sign = ri == 1 and x > -48 and not getattr(c, "signed", False)   # the company sign, near the middle
            if sign:
                roof, props = "flat", []
            c.block(x + w / 2, w, h, dd, z, col, roof, props, win="round" if r.random() < 0.15 else "box")
            if sign:
                c.signed = True
                c.billboard(x + w / 2, h + 0.6, z + 1, "CLAW INC.")
            x += w + float(r.uniform(0.8, 3.5) if ri == 0 else r.uniform(2.0, 7.0))
    return c.m


# a flat cartoon light: bright fronts, one shade band on the sides, no reflections
TOON = dict(space="world", key=(-0.45, 0.55, 0.7), key_col=(1, 1, 1), key_int=0.75, fill=(0.6, 0.3, 0.5),
            fill_col=(1, 1, 1), fill_int=0.0, sky=(1, 1, 1), ground=(0.82, 0.82, 0.9), amb=0.55, rim=0.0, extra=(),
            glow=0.0, fog_col=(0.8, 0.9, 1), bg=None, shadow_soft=1.0)
OW = 4   # outline width (px)

crop = None
for lights in (False, True):
    t = time.time()
    m = build(lights)
    lo, hi = m.bounds()
    img = G.render(m, (WPX, WPX // 4), yaw=0, pitch=4, persp=False, toon=3, lines=not lights, ss=2,
                   shadows=not lights, ao=False, light=TOON, outline=None, margin=0.01)
    if not lights:
        img = F.op_outline(img, OW, "#2a2140")
        img = img.crop((img.width // 2 - WPX // 2, img.height // 2 - WPX // 8, img.width // 2 - WPX // 2 + WPX, img.height // 2 - WPX // 8 + WPX // 4))
    if crop is None:      # both pictures are cut to the drawing's box, so they line up
        bb = img.getbbox()
        scale = (bb[2] - bb[0] - 2 * OW) / float(hi[0] - lo[0])     # pixels per metre
        crop = (bb[0] - 2, bb[1] - 2, bb[2] + 2, bb[3] + 2)
        cw, ch = crop[2] - crop[0], crop[3] - crop[1]
        info = {"x": round(float(lo[0] + hi[0]) / 2, 1), "w": round(cw / scale, 1), "h": round(ch / scale, 1), "base": round(-(OW + 2) / scale, 2)}
        print("CITY =", json.dumps(info))
    img = img.crop(crop)
    if lights:
        bg = Image.new("RGBA", img.size, (0, 0, 0, 255))
        bg.alpha_composite(img)
        bg.convert("RGB").save(f"{OUT}/city-lights.webp", quality=80, method=6)
    else:
        img.save(f"{OUT}/city-day.webp", quality=88, method=6, alpha_quality=90)
    print("lights" if lights else "day", img.size, round(time.time() - t, 1), "s")
