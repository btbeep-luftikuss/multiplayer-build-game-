# What the places' pictures are made with: an Art (a model built from simple shapes in flat cartoon colours, in
# metres, standing on y = 0 and facing +z), parts that many places use (roofs, windows, trees, rocks…), and the
# sheet that renders the models and packs them into one picture. See places.py and README.md.
import math, zlib
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
import forge as F
import forge3d as G
from forge3d import Model, box, rounded_box, cylinder, cone, sphere, extrude, torus, tube, lathe, icosphere

INK = "#2a2140"
_Shadow = G.ShadowMap
G.ShadowMap = lambda flat, d, c, R, res: _Shadow(flat, d, c, R, int(min(2600, max(res, res * R / 16))))    # (finer for wide pictures)
TOON = dict(space="world", key=(-0.45, 0.55, 0.7), key_col=(1, 1, 1), key_int=0.75, fill=(0.6, 0.3, 0.5), fill_col=(1, 1, 1),
            fill_int=0.0, sky=(1, 1, 1), ground=(0.82, 0.82, 0.9), amb=0.55, rim=0.0, extra=(), glow=0.0, fog_col=(0.8, 0.9, 1),
            bg=None, shadow_soft=1.0)


def shade(c, k):
    """a colour, darker (k < 1) or mixed towards white (k > 1)"""
    r = [int(c[i:i + 2], 16) for i in (1, 3, 5)]
    r = [v * k if k <= 1 else v + (255 - v) * (k - 1) for v in r]
    return "#" + "".join(f"{int(max(0, min(255, v))):02x}" for v in r)


def mix(a, b, t):
    A, B = ([int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in (a, b))
    return "#" + "".join(f"{int(x + (y - x) * t):02x}" for x, y in zip(A, B))


class Art:
    """Everything is added with a colour. lit: it glows after dark (a window, a lamp): those parts, and only those,
    are drawn again in the night picture (glow: the colour there)."""

    def __init__(s, lights=False, seed=1):
        s.lights, s.r, s.m, s.mats = lights, np.random.default_rng(seed), Model("art"), {}
        s.has_light = False
        s.stack = []

    def rnd(s, a=0.0, b=1.0): return float(s.r.uniform(a, b))
    def pick(s, seq): return seq[int(s.r.integers(len(seq)))]

    def mat(s, color, lit, glow, tex, area=False):
        key = (color, lit, glow, str(tex), area)
        if key not in s.mats:
            n = f"m{len(s.mats)}"
            if s.lights == "area": s.m.mat(n, "#ffffff", emissive=("#ffffff", 1.0), rough=1.0) if area else s.m.mat(n, "#000000", rough=1.0)
            elif s.lights: s.m.mat(n, glow or "#ffd56b", emissive=(glow or "#ffd56b", 1.0), rough=1.0) if lit else s.m.mat(n, "#000000", rough=1.0)
            elif tex is not None: s.m.mat(n, "#ffffff", tex=tex, rough=None)
            else: s.m.mat(n, color, rough=0.95, metal=0.0)
            s.mats[key] = n
        return s.mats[key]

    def add(s, part, color, lit=False, glow=None, tex=None, area=False):                # area: a picture's paint goes on this (see Lava)
        if lit: s.has_light = True
        s.m.add(part, s.mat(color, lit, glow, tex, area))
        return s

    # everything added until pop() is one group, which is then turned, scaled and moved into place
    def push(s): s.stack.append(len(s.m.parts)); return s
    def pop(s, x=0, y=0, z=0, turn=0, scale=1, tilt=0):
        for p in s.m.parts[s.stack.pop():]:
            v = p.v * np.array(scale, float)
            for ang, i, j in ((tilt, 0, 1), (turn, 2, 0)):
                if ang:
                    a = math.radians(ang); c, q = math.cos(a), math.sin(a)
                    vi, vj = v[:, i] * c - v[:, j] * q, v[:, i] * q + v[:, j] * c
                    v = v.copy(); v[:, i], v[:, j] = vi, vj
            p.v = v + np.array([x, y, z], float)
        return s

    # ---- shapes: centres in x and z; y is the bottom
    def box(s, w, h, d, c, x=0, y=0, z=0, r=0.0, rz=0, ry=0, **k):
        p = rounded_box(w, h, d, min(r, w * .45, h * .45, d * .45), 2) if r else box(w, h, d)
        if rz or ry: p = p.rotate(y=ry, z=rz)
        return s.add(p.move(x, y + h / 2, z), c, **k)
    def cyl(s, r, h, c, x=0, y=0, z=0, top=None, n=18, rx=0, rz=0, **k):
        p = cylinder(r, h, n, r_top=r if top is None else max(top, 1e-3))
        if rx or rz: return s.add(p.rotate(x=rx, z=rz).move(x, y, z), c, **k)      # (lying: y is the centre)
        return s.add(p.move(x, y + h / 2, z), c, **k)
    def cone(s, r, h, c, x=0, y=0, z=0, n=18, ry=0, **k): return s.add(cone(r, h, n).rotate(y=ry).move(x, y + h / 2, z), c, **k)
    def ball(s, r, c, x=0, y=0, z=0, sx=1, sy=1, sz=1, n=18, **k): return s.add(sphere(r, n, max(8, n * 2 // 3)).scale(sx, sy, sz).move(x, y, z), c, **k)   # (y: the middle)
    def dome(s, r, c, x=0, y=0, z=0, sy=1, n=24, **k):
        a = [(r * math.cos(t), r * sy * math.sin(t)) for t in np.linspace(0, math.pi / 2, 9)]
        return s.add(lathe([(0, 0)] + a[:-1] + [(0, r * sy)], n).move(x, y, z), c, **k)
    def ring(s, R, r, c, x=0, y=0, z=0, flat=False, n=32, **k): return s.add((torus(R, r, n, 8) if flat else torus(R, r, n, 8).rotate(x=90)).move(x, y, z), c, **k)
    def poly(s, pts, d, c, x=0, y=0, z=0, rz=0, ry=0, **k):    # an outline in x, y, d thick (centred on z)
        p = extrude([(float(a), float(b)) for a, b in pts], d)
        lo, hi = p.bounds(); p = p.move(0, 0, -(lo[2] + hi[2]) / 2)
        if rz or ry: p = p.rotate(z=rz).rotate(y=ry)
        return s.add(p.move(x, y, z), c, **k)
    def pole(s, a, b, r, c, n=8, **k): return s.add(tube([tuple(map(float, a)), tuple(map(float, b))], r, n), c, **k)
    def line(s, pts, r, c, n=6, **k): return s.add(tube([tuple(map(float, p)) for p in pts], r, n), c, **k)
    def turned(s, prof, c, x=0, y=0, z=0, n=24, **k): return s.add(lathe([(float(a), float(b)) for a, b in prof], n).move(x, y, z), c, **k)
    def rock(s, r, c, x=0, y=0, z=0, sx=1, sy=0.7, sz=0.9, seed=0, rough=0.16, sub=1, **k):
        p = icosphere(r, sub, crease=12); q = np.random.default_rng(seed + 11)
        for part in getattr(p, "parts", [p]):
            u, inv = np.unique(np.round(part.v, 5), axis=0, return_inverse=True)
            part.v = part.v * (1 + q.uniform(-rough, rough, len(u)))[inv.ravel()][:, None]
        return s.add(p.scale(sx, sy, sz).move(x, y + r * sy * 0.55, z), c, **k)

    # ---- parts of buildings
    def gable(s, w, h, d, c, x=0, y=0, z=0, trim=None, over=0.12, thick=0.0):       # a pitched roof, its gable to the front
        W, D = w * (1 + over), d * (1 + over)
        s.poly([(-W / 2, 0), (W / 2, 0), (0, h)], D, c, x, y, z)
        if trim:                                                                  # boards along the edge of the gable, and rows of tiles
            t = max(.12, w * .03)
            for q in (-1, 1): s.poly([(0, h + t), (0, h - t * 1.2), (q * W / 2 - q * t, -t * .4), (q * (W / 2 + t), -t * .4)][::q], .22, trim, x, y, z + D / 2 + .08)
        return s
    def saddle(s, w, h, d, c, x=0, y=0, z=0, over=0.12, rows=4):                    # a pitched roof seen from its long side
        W, D = w * (1 + over), d * (1 + over)
        prof = [(-D / 2, 0), (D / 2, 0), (0, h)]
        s.poly(prof, W, c, x, y, z, ry=90)
        L = math.hypot(D / 2, h); a = math.degrees(math.atan2(h, D / 2))
        for i in range(rows):                                                     # rows of tiles
            t = (i + .15) / rows
            s.add(box(W * 1.004, .1, L / rows * .5).rotate(x=a).move(x, y + h * t + L / rows * .22 * math.sin(math.radians(a)) + .06, z + D / 2 * (1 - t) - L / rows * .22 * math.cos(math.radians(a))), shade(c, .87 if i % 2 else 1.12))
        s.box(W * 1.01, .22, .4, shade(c, .75), x, y + h - .1, z)
        return s
    def window(s, x, y, z, w=1.1, h=1.4, frame="#fffaf0", glass="#cfeaff", lit=True, bars=True, sill=None, shutters=None, box=None):
        s.box(w + .28, h + .28, .16, frame, x, y - .14, z)
        s.box(w, h, .2, glass, x, y, z + .03, lit=lit)
        if bars: s.box(.1, h, .26, frame, x, y, z + .03).box(w, .1, .26, frame, x, y + h * .52, z + .03)
        if sill: s.box(w + .5, .16, .42, sill, x, y - .3, z + .1)
        if shutters:
            for q in (-1, 1): s.box(w * .42, h + .16, .18, shutters, x + q * (w * .5 + w * .3), y - .08, z + .04)
        if box:                                                                   # a flower box
            s.box(w + .4, .34, .44, "#a0612e", x, y - .5, z + .24)
            for i in range(4): s.ball(.2, "#5cb85a" if i % 2 else shade("#5cb85a", .85), x - w * .5 + i * w / 3, y - .12, z + .3, n=8).ball(.13, box, x - w * .42 + i * w / 3.4, y + .02, z + .42, n=8)
        return s
    def windows(s, x0, x1, y0, y1, z, nx, ny, w=1.0, h=1.3, chance=.6, shape="box", **k):
        for j in range(ny):
            for i in range(nx):
                x, y = x0 + (x1 - x0) * (i + .5) / nx, y0 + (y1 - y0) * (j + .5) / ny - h / 2
                on = s.rnd() < chance
                if shape == "round": s.cyl(w * .62, .16, k.get("frame", "#fffaf0"), x, y + h / 2, z, rx=90).cyl(w * .48, .22, k.get("glass", "#cfeaff"), x, y + h / 2, z + .03, rx=90, lit=on)
                elif shape == "arch": s.box(w, h, .2, k.get("glass", "#5d5a86"), x, y, z, lit=on).cyl(w / 2, .2, k.get("glass", "#5d5a86"), x, y + h, z, rx=90, lit=on)
                else: s.window(x, y, z, w, h, lit=on, **k)
        return s
    def door(s, x, y, z, w=1.2, h=2.2, c="#a0612e", frame="#fffaf0", arch=False, knob="#ffd23d"):
        s.box(w + .34, h + .17, .14, frame, x, y, z)
        if arch: s.cyl(w / 2 + .17, .14, frame, x, y + h, z, rx=90).cyl(w / 2, .2, c, x, y + h, z + .03, rx=90)
        s.box(w, h, .2, c, x, y, z + .04)
        for i in range(1, 3): s.box(.05, h * .92, .24, shade(c, .78), x - w / 2 + w * i / 3, y + .04, z + .04)
        return s.ball(.1, knob, x + w * .3, y + h * .48, z + .2, n=8)
    def chimney(s, x, y, z, h=1.6, w=.8, c="#c9826a", cap="#fffaf0"):
        s.box(w, h, w, c, x, y, z)
        for i in range(int(h / .42)): s.box(w * .5, .1, w + .04, shade(c, .84), x + (.16 if i % 2 else -.16) * w, y + .2 + i * .42, z)
        return s.box(w * 1.28, .24, w * 1.28, cap, x, y + h, z)
    def awning(s, w, d, a, b, x, y, z, n=8, drop=.35):
        for i in range(n):
            c = a if i % 2 else b
            s.add(box(w / n, .14, d).rotate(x=20).move(x - w / 2 + (i + .5) * w / n, y, z + d / 2), c)
            s.cyl(w / n / 2, .12, c, x - w / 2 + (i + .5) * w / n, y - d * .18, z + d * .97, rx=90, n=12)
        return s
    def fence(s, w, x, z, c="#fff4e0", gap=1.0, h=1.1, pointy=True, rails=2, y=0):
        for i in range(int(w / gap) + 1):
            px = x - w / 2 + i * gap
            s.box(gap * .42, h, .14, c, px, y, z)
            if pointy: s.poly([(-gap * .21, 0), (gap * .21, 0), (0, gap * .26)], .14, c, px, y + h, z)
        for j in range(rails): s.box(w, .13, .1, shade(c, .88), x, y + h * (.25 + .45 * j), z - .1)
        return s
    def stones(s, x0, x1, y0, y1, z, c, n=14, w=.8, h=.36, d=.1, seed=None):        # a few of a wall's stones showing
        for _ in range(n):
            x, y = s.rnd(x0 + w * .6, x1 - w * .6), s.rnd(y0, y1 - h)
            s.box(w * s.rnd(.7, 1.2), h, d, shade(c, s.pick([.86, .9, 1.25])), x, round((y - y0) / (h * 1.35)) * h * 1.35 + y0, z, r=.06)
        return s
    def crenels(s, w, x, y, z, d, c, tooth=1.0, h=1.1, thick=.7):
        n = max(2, int(round(w / tooth)) // 2 * 2 + 1)
        for i in range(0, n, 2):
            s.box(w / n, h, thick, c, x - w / 2 + (i + .5) * w / n, y, z + d / 2 - thick / 2)
        return s
    def flag(s, x, y, z, c, h=3.0, size=1.6, pole="#e8ebf3", tail=True):
        s.cyl(.09, h, pole, x, y, z, n=8).ball(.17, "#ffd23d", x, y + h, z, n=8)
        pts = [(0, 0), (size * .5, .12), (size, -.05), (size * (.8 if tail else 1), -.35), (size, -.72), (size * .5, -.55), (0, -.7)]
        return s.poly([(a, b) for a, b in pts][::-1], .1, c, x + .08, y + h - .15, z)
    def lamp(s, x=0, z=0, h=4.6, c="#4b4763", arm=0.8, glow="#fff0a8", y=0):
        s.cyl(.26, .4, c, x, y, z, n=10).cyl(.1, h, c, x, y, z, n=8)
        if arm: s.line([(x, y + h, z), (x + arm * .4, y + h + .3, z), (x + arm, y + h + .1, z)], .08, c)
        return s.cone(.42, .4, c, x + arm, y + h - .15, z).ball(.27, "#fff3c4", x + arm, y + h - .18, z, lit=True, glow=glow, n=12)
    def barrel(s, x, y=0, z=0, r=.5, h=1.2, c="#b57d46", hoop="#6a6478"):
        s.turned([(0, 0), (r * .84, 0), (r, h * .3), (r, h * .7), (r * .84, h), (0, h)], c, x, y, z, 16)
        for t in (.2, .8): s.cyl(r * .99, h * .08, hoop, x, y + h * t - h * .04, z, n=16)
        return s
    def crate(s, x, y=0, z=0, a=1.2, c="#d9a066", ry=0):
        s.push(); s.box(a, a, a, c)
        for q in (-1, 1): s.box(a * .16, a * 1.03, a * 1.05, shade(c, .8), q * a * .43).box(a * 1.05, a * .16, a * 1.05, shade(c, .8), 0, a * (.42 + q * .44))
        s.box(a * .13, a * 1.1, a * .06, shade(c, .8), 0, -a * .05, a * .5, rz=38)
        return s.pop(x, y, z, ry)
    def sack(s, x, y=0, z=0, r=.5, c="#d8bd86"): return s.ball(r, c, x, y + r * .8, z, sy=.95, n=14).cone(r * .45, r * .6, shade(c, .9), x, y + r * 1.55, z, n=10).cyl(r * .22, r * .14, "#a0612e", x, y + r * 1.66, z, n=8)
    def wheel(s, r, c, x, y, z, d=.3, hub="#e8ebf3", n=20): return s.cyl(r, d, c, x, y, z, rx=90, n=n).cyl(r * .55, d + .06, hub, x, y, z, rx=90, n=14).cyl(r * .2, d + .12, shade(hub, .6), x, y, z, rx=90, n=8)
    def gear(s, r, n, d, c, x=0, y=0, z=0, hole="#5a5470", ry=0):
        pts = []
        for i in range(n):
            for k, q in ((0, .82), (.22, 1), (.5, 1), (.72, .82)): a = (i + k) / n * math.tau; pts.append((math.cos(a) * r * q, math.sin(a) * r * q))
        s.poly(pts, d, c, x, y, z, ry=ry).cyl(r * .6, d + .08, shade(c, .86), x, y, z, rx=90, n=24)
        for i in range(5): a = i / 5 * math.tau; s.cyl(r * .13, d + .14, hole, x + math.cos(a) * r * .4, y + math.sin(a) * r * .4, z, rx=90, n=10)
        return s.cyl(r * .17, d + .3, hole, x, y, z, rx=90, n=12)

    # ---- plants and ground
    def leaves(s, x, y, z, r, c, n=6, flat=.85, fruit=None):                         # a crown of puffs, darker below
        s.ball(r, shade(c, .84), x, y, z - r * .1, sy=flat)
        for i in range(n):
            a = i / n * math.tau + .4
            s.ball(r * s.rnd(.5, .66), c if i % 2 else shade(c, 1.1), x + math.cos(a) * r * .72, y + math.sin(a) * r * .52 * flat + r * .12, z + r * .5, n=14)
        s.ball(r * .6, shade(c, 1.18), x - r * .22, y + r * .5, z + r * .5, n=14)
        if fruit:
            for i in range(9): a = s.rnd(0, math.tau); q = s.rnd(.2, .95) * r; s.ball(r * .1, fruit, x + math.cos(a) * q, y + math.sin(a) * q * .7, z + r * 1.08 - q * .3, n=8)
        return s
    def tree(s, x=0, z=0, h=6, c="#6cc96a", bark="#8a5a36", y=0, fruit=None):
        s.turned([(0, 0), (h * .1, 0), (h * .06, h * .1), (h * .045, h * .5), (0, h * .52)], bark, x, y, z, 10)
        s.pole((x, y + h * .36, z), (x - h * .16, y + h * .56, z), h * .024, bark).pole((x, y + h * .32, z), (x + h * .18, y + h * .52, z), h * .024, bark)
        s.leaves(x - h * .2, y + h * .58, z - .1, h * .2, shade(c, .92), 5).leaves(x + h * .21, y + h * .55, z - .1, h * .19, shade(c, .92), 5)
        return s.leaves(x, y + h * .72, z, h * .27, c, 7, fruit=fruit)
    def pine(s, x=0, z=0, h=8, c="#3fae6e", snow=None, y=0, tiers=5, bark="#7a5034"):
        s.cyl(h * .045, h * .2, bark, x, y, z, n=10)
        for i in range(tiers):
            t = i / tiers; r = h * .27 * (1 - t * .82); hh = h * .34 * (1 - t * .35); yy = y + h * (.12 + .74 * t)
            n = 14
            prof = [(0, 0), (r * .8, hh * .04), (r, -hh * .06), (r * .45, hh * .5), (0, hh)]
            s.turned(prof[1:], shade(c, .82 + .3 * t), x, yy, z, n)
            for k in range(7):                                                     # drooping tips round the front
                a = math.radians(-100 + k * 33 + i * 17); s.cone(r * .16, r * .34, shade(c, .74 + .3 * t), x + math.sin(a) * r * .92, yy - r * .26, z + math.cos(a) * r * .92, n=6)
            if snow: s.turned([(r * .82, hh * .1), (r * .6, hh * .36), (r * .3, hh * .72), (0, hh * 1.02)], snow, x, yy + .03, z + .02, n)
        return s
    def bush(s, x=0, z=0, r=1, c="#5cc46a", flower=None, y=0):
        s.leaves(x, y + r * .7, z, r, c, 6, .8)
        if flower:
            for i in range(8): a = s.rnd(-1.2, 1.2); s.ball(r * .1, flower, x + math.sin(a) * r * s.rnd(.2, 1), y + r * s.rnd(.4, 1.35), z + r * 1.02, n=8)
        return s
    def grass(s, x, z, h=.7, c="#5fb84f", n=7, y=0, w=.5):
        for i in range(n):
            u = (i / (n - 1) - .5) * 2 if n > 1 else 0
            s.add(cone(h * .1, h * (1.1 - .4 * abs(u)), 4).move(0, h * .5, 0).rotate(z=-u * 32).move(x + u * w * .5, y, z + s.rnd(-.1, .1)), shade(c, s.pick([.85, 1, 1.15])))
        return s
    def flower(s, x, z, h=.8, c="#ff8fc0", mid="#ffd23d", y=0, r=.16):
        s.cyl(.035, h, "#4fae48", x, y, z, n=5).ball(.12, "#5cb85a", x + .12, y + h * .4, z, sy=.4, n=6)
        for i in range(6): a = i / 6 * math.tau; s.ball(r * .62, c, x + math.cos(a) * r, y + h + math.sin(a) * r, z, sz=.5, n=8)
        return s.ball(r * .6, mid, x, y + h, z + .06, n=8)
    def cactus(s, x=0, z=0, h=4, c="#4fae6a", y=0, flower="#ff8fc0", arms=2):
        r = h * .11
        def limb(px, py, L, q):
            s.cyl(q, L, c, px, py, z, n=16).ball(q, c, px, py + L, z)
            for k in range(-2, 3): a = k * .52; s.box(.06, L * .96, .06, shade(c, .74), px + math.sin(a) * q, py + .1, z + math.cos(a) * q)
        limb(x, y, h * .88, r)
        for q, t in ((-1, .36), (1, .5), (-1, .68))[:arms]:
            s.cyl(r * .6, h * .2, c, x + q * h * .13, y + h * t, z, rz=90, n=12).ball(r * .62, c, x + q * h * .23, y + h * t, z); limb(x + q * h * .23, y + h * t, h * .2, r * .6)
        for i in range(5): a = i / 5 * math.tau; s.ball(r * .3, flower, x + math.cos(a) * r * .45, y + h * .88 + r * 1.05, z + math.sin(a) * r * .45, n=8)
        return s.ball(r * .24, "#ffd23d", x, y + h * .88 + r * 1.2, z + .05, n=8)
    def palm(s, x=0, z=0, h=8, lean=.22, c="#45b35d", y=0):
        pts = [(x + lean * h * t * t, y + h * t, z) for t in np.linspace(0, 1, 9)]
        s.add(tube(pts, [h * .045 * (1.25 - .55 * t) for t in np.linspace(0, 1, 9)], 10), "#c48d55")
        for i in range(1, 9): s.cyl(h * .045 * (1.38 - .5 * i / 9), h * .022, "#9c6a3a", x + lean * h * (i / 9) ** 2, y + h * i / 9, z, n=10)
        tx, ty = pts[-1][0], pts[-1][1]
        for i in range(9):
            a = i / 9 * math.tau + .3; L = h * .42; dx, dz = math.cos(a), math.sin(a) * .7
            spine = [(tx + dx * L * t, ty + L * (.42 * t - .95 * t * t), z + dz * L * t) for t in np.linspace(0, 1, 6)]
            cc = c if i % 2 else shade(c, .82)
            s.line(spine, .05 * h / 6, shade(c, .7))
            for j in range(1, 6):                                                  # leaflets hanging from it
                p, q = spine[j - 1], spine[j]; w = L * .3 * (1.05 - .15 * j)
                s.add(tube([p, ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - w * .3, (p[2] + q[2]) / 2 + .06), q], [w * .22, w * .4, w * .16], 6), cc)
        for q in (-1, 0, 1): s.ball(h * .035, "#8a5a2e", tx + q * h * .035, ty - h * .03, z + h * .05, n=10)
        return s


# ---------- the sheet ----------

class Sheet:
    """The pictures of one place, packed into one image (at most 4096 wide). pic(name, fn, ppm): fn(art) builds the model;
    ppm: pixels per metre (about what the screen shows at the depth it's used); turn: degrees, so that a side shows."""
    W = 4096

    def __init__(s, name, only=None): s.name, s.jobs = name, []
    def pic(s, name, fn, ppm=30, turn=0, pitch=5, ow=3, seed=None, lines=True, crop=None, paint=None): s.jobs.append((name, fn, ppm, turn, pitch, ow, seed, lines, crop, paint)); return s    # crop: (x0, x1), cut straight there; paint(Lava): lava on the model's `area`s

    def draw(s, job, lights=False):
        name, fn, ppm, turn, pitch, ow, seed, lines, crop, paint = job
        a = Art(lights, zlib.crc32((seed or name).encode()) % 9999)
        fn(a)
        if lights is True and not a.has_light: return None
        m = a.m.merge_parts()
        if turn: m = m.rotate(y=turn)
        lo, hi = m.bounds(); wide = crop[1] - crop[0] if crop else hi[0] - lo[0]
        c, q = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))
        # how wide and high it is on the picture, and where the ground's (0, 0, 0) is
        top, low = hi[1] * c - lo[2] * q, lo[1] * c - hi[2] * q
        ppm = min(ppm, (s.W - 4 * ow - 4) / wide)
        w, h = math.ceil((hi[0] - lo[0]) * ppm) + 2, math.ceil((top - low) * ppm) + 2
        margin = 0.0
        ss = 3 if w * h < 400_000 else 2
        im = G.render(m, (w, h), yaw=0, pitch=pitch, persp=False, toon=3, lines=lines and not lights, ss=ss, shadows=not lights, ao=False, light=TOON, outline=None, margin=margin, ink=INK)
        bb = im.getbbox()
        kx = (bb[2] - bb[0]) / max(1e-6, hi[0] - lo[0])
        if not lights: im = F.op_outline(im, ow, INK)
        else: im = F.pad_img(im, ow)
        box_ = im.getbbox() if not lights else None
        # the picture is fitted to the model's box, whose lower edge is `low` and left edge `lo[0]`
        ox, oy = bb[0] + ow - lo[0] * kx, bb[3] + ow + low * kx
        if crop and box_: box_ = (max(box_[0], round(ox + crop[0] * kx)), box_[1], min(box_[2], round(ox + crop[1] * kx)), box_[3])
        return im, box_, ox, oy, kx, a.has_light

    def one(s, name):
        """one picture, cut out: its image, its lights, and where it is"""
        job = next(j for j in s.jobs if j[0] == name)
        im, bb, ox, oy, k, lit = s.draw(job)
        li = s.draw(job, True)[0].crop(bb) if lit else None
        if job[9]:
            paint = Lava(im, s.draw(job, "area")[0], ox, oy, k, job[4]); job[9](paint)
            im, glow = paint.done(); glow = glow.crop(bb)
            li = glow if li is None else Image.merge("RGBA", [*ImageChops.lighter(li.convert("RGB"), glow.convert("RGB")).split(), glow.getchannel("A")])
        return dict(name=name, im=im.crop(bb), li=li, x0=(bb[0] - ox) / k, y0=(oy - bb[3]) / k, k=k)

    def make(s, out, done, quality=86):
        # packed tallest first, each as high up as it fits (the skyline of what's there so far, in steps of 4 px)
        gap, Q = 4, 4; sky = np.zeros(s.W // Q, int)
        for d in sorted(done, key=lambda d: (-d["im"].height, -d["im"].width)):
            w, h = d["im"].size; n = -(-(w + gap) // Q)
            if n > len(sky): n = len(sky)
            tops = np.lib.stride_tricks.sliding_window_view(sky, n).max(1); i = int(tops.argmin())
            d["at"] = (i * Q, int(tops[i])); sky[i:i + n] = -(-(tops[i] + h + gap) // Q) * Q
        H = (int(sky.max()) + 7) // 8 * 8
        if H > 4096: raise ValueError(f"{s.name} is {H} px high")
        W = min(s.W, (max(d["at"][0] + d["im"].width for d in done) + 7) // 8 * 8)
        sheet = Image.new("RGBA", (W, H), (0, 0, 0, 0)); night = Image.new("RGB", (W, H), (0, 0, 0)); has = False
        for d in done:
            sheet.paste(d["im"], d["at"])
            if d["li"] is not None:
                has = True
                night.paste(d["li"].convert("RGB"), d["at"], d["li"].getchannel("A"))
        sheet.save(f"{out}/{s.name}.webp", quality=quality, method=6, alpha_quality=90)
        if has: night.resize((W // 2, H // 2), Image.LANCZOS).save(f"{out}/{s.name}-lights.webp", quality=76, method=6)
        # [x, y, w, h (pixels), left edge and bottom edge from the model's origin (metres), pixels per metre]
        return {"size": [W, H], "lights": has, "pics": {d["name"]: [*d["at"], *d["im"].size, round(d["x0"], 3), round(d["y0"], 3), round(d["k"], 2)] for d in done}}


# ---------- lava ----------

class Lava:
    """Lava painted on a picture, where its model's `area`s show: streams that run into each other and end in round drops,
    from yellow-hot to dark red, with an inked edge and a glow on the rock around them. In metres, like the model."""
    HEAT = [(0, "#a8281e"), (.22, "#d93a1c"), (.45, "#f5641e"), (.66, "#ff9626"), (.84, "#ffc23c"), (1, "#ffe884")]
    S = 2

    def __init__(s, im, area, ox, oy, k, pitch):
        s.im, s.ox, s.oy, s.k = im, ox, oy, k; s.c, s.q = math.cos(math.radians(pitch)), math.sin(math.radians(pitch)); s.z, s.melt = 0, .35
        size = (im.width * s.S, im.height * s.S)
        s.area = area.convert("RGB").getchannel("G").resize(size, Image.BILINEAR)
        s.body, s.heat, s.dark, s.pit = (Image.new("L", size, 0) for _ in range(4))
        s.d = [ImageDraw.Draw(i) for i in (s.body, s.heat, s.dark, s.pit)]

    def at(s, x, y): return (s.ox + x * s.k) * s.S, (s.oy - (y * s.c - s.z * s.q) * s.k) * s.S

    def dot(s, x, y, w, h=None, heat=.6, on=0):
        (X, Y), W, H = s.at(x, y), w * s.k * s.S, (h or w) * s.k * s.S; box_ = (X - W, Y - H, X + W, Y + H)
        s.d[on].ellipse(box_, fill=255)
        if on == 0: s.hotter([(box_, heat)])

    def hotter(s, spots):
        """the heat of these ellipses, where it's hotter than what's there already"""
        x0, y0 = (int(max(0, min(b[i] for b, _ in spots) - 2)) for i in (0, 1)); x1, y1 = (int(min(s.heat.size[i - 2], max(b[i] for b, _ in spots) + 2)) for i in (2, 3))
        if x1 <= x0 or y1 <= y0: return
        im = Image.new("L", (x1 - x0, y1 - y0), 0); d = ImageDraw.Draw(im)
        for b, e in spots: d.ellipse((b[0] - x0, b[1] - y0, b[2] - x0, b[3] - y0), fill=int(max(0, min(1, e)) * 255))
        s.heat.paste(ImageChops.lighter(im, s.heat.crop((x0, y0, x1, y1))), (x0, y0))

    # a stream through these points (x, y, half its width, heat); a hotter core runs down the middle of it
    def stream(s, pts, core=.5):
        P = np.asarray(pts, float); spots = []
        for f, up in ((1, 0), (core, .2), (core * .45, .36)):
            for A, B in zip(P[:-1], P[1:]):
                n = max(1, int(np.hypot(*(B - A)[:2]) * s.k * s.S / 2))
                for u in np.linspace(0, 1, n, endpoint=False):
                    x, y, w, e = A + (B - A) * u
                    if f < 1 and e + up < .5: continue                                 # (cooled down: no core any more)
                    X, Y = s.at(x, y); W = w * f * s.k * s.S; spots.append(((X - W, Y - W, X + W, Y + W), e + up))
                    if f == 1: s.d[0].ellipse(spots[-1][0], fill=255)
        s.hotter(spots)

    def done(s, ink="#4a1a22", line=1.6, glow=2.2):
        S = s.S; A = np.asarray(s.area, float) / 255
        blur = lambda im, px: np.asarray(im.filter(ImageFilter.GaussianBlur(float(px * S))), float) / 255
        soft = blur(s.body, s.melt * s.k * .5); step = lambda v, t, w=.06: np.clip((v - t) / w + .5, 0, 1)
        body = step(soft, .46) * A                                                      # (blurred and cut off again: that melts streams together)
        edge = step(blur(Image.fromarray((body * 255).astype("uint8")), line), .08, .1) * A
        # the heat, in clear steps like the rest of the cartoon
        w = blur(s.body, 1.2) + 1e-3; e = np.clip(blur(s.heat, 1.2) / w, 0, 1)
        lv = np.array([a for a, _ in s.HEAT]); co = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for _, c in s.HEAT], float)
        hot = np.stack([np.interp(e, lv, co[:, i]) for i in range(3)], -1); band = np.zeros_like(hot) + co[0]
        for i in range(1, len(lv)): band += (co[i] - co[i - 1]) * step(e, (lv[i] + lv[i - 1]) / 2, .05)[..., None]
        col = band * .72 + hot * .28
        base = np.asarray(s.im.convert("RGBA").resize(s.area.size, Image.BICUBIC), float); rgb, al = base[..., :3], base[..., 3:]
        pit = blur(s.pit, .6) * A; dark = blur(s.dark, .7) * A
        rgb = rgb * (1 - pit[..., None]) + np.array([58, 22, 34.]) * pit[..., None]
        halo = np.clip(blur(Image.fromarray((body * 255).astype("uint8")), glow * s.k / 2) * 1.5, 0, 1)[..., None] * A[..., None]
        rgb = rgb + (np.array([255, 92, 40.]) - rgb) * halo * .42                        # its light on the rock
        I = np.array([int(ink[i:i + 2], 16) for i in (1, 3, 5)], float)
        rgb = rgb * (1 - edge[..., None]) + I * edge[..., None]
        col = col * (1 - .8 * dark[..., None]) + np.array([120, 30, 30.]) * .8 * dark[..., None]
        rgb = rgb * (1 - body[..., None]) + col * body[..., None]
        out = Image.fromarray(np.concatenate([np.clip(rgb, 0, 255), al], -1).astype("uint8"), "RGBA").resize(s.im.size, Image.LANCZOS)
        shine = col * body[..., None] * (.35 + .65 * e[..., None]) + np.array([255, 84, 30.]) * halo * .3 * (1 - body[..., None])
        li = Image.fromarray(np.concatenate([np.clip(shine, 0, 255), np.full_like(al, 255)], -1).astype("uint8"), "RGBA").resize(s.im.size, Image.LANCZOS)
        return out, li


# ---------- land ----------

def mesh(a, V, faces, color, crease=0, **k):
    if not len(faces): return
    f = np.asarray(faces, int); used, inv = np.unique(f, return_inverse=True)
    a.add(G.Part(np.asarray(V, float)[used], inv.reshape(-1, 3), None, crease), color, **k)


def peak(a, x, z, r, h, rock="#8f9ccc", snow="#ffffff", line=0.55, seed=1, rows=9, n=22, y=-1.0, rough=0.3, steep=1.25, squash=0.6, shades=(1, .9, 1.08), bands=None):
    """a craggy mountain: ridges run down from the top; above `line` (0..1) it's snow, lower in the gullies.
    bands: colours for its layers instead (from the bottom up)"""
    q = np.random.default_rng(seed)
    ridge = q.uniform(-1, 1, n); ridge = (ridge + np.where(np.arange(n) % 2, .9, -.9)) * .5
    V, F = [], []
    for i in range(rows):
        t = i / rows
        for j in range(n):
            ang = j / n * math.tau
            k = r * (1 - t) ** steep * (1 + rough * ridge[j] * (1 - .5 * t) + q.uniform(-.07, .07))
            V.append((x + math.cos(ang) * k + q.uniform(-.02, .02) * r, y + h * (t + q.uniform(-.018, .018) * (i > 0)), z + math.sin(ang) * k * squash))
    V.append((x + r * .02, y + h, z)); top = len(V) - 1
    groups = {}
    for i in range(rows):
        for j in range(n):
            j2 = (j + 1) % n; p, p2 = i * n + j, i * n + j2
            tris = [(p, p + n, p2), (p2, p + n, p2 + n)] if i < rows - 1 else [(p, top, p2)]
            for tri in tris:
                hh = (sum(V[v][1] for v in tri) / 3 - y) / h
                if bands: key = ("b", min(len(bands) - 1, int(hh * len(bands))))
                elif snow and hh > line - .12 * ridge[j] + q.uniform(-.05, .05): key = ("s", 0)
                else: key = ("r", j % len(shades))
                groups.setdefault(key, []).append(tri)
    for (kind, i), f in groups.items(): mesh(a, V, f, bands[i] if kind == "b" else snow if kind == "s" else shade(rock, shades[i]))


def slope(a, f, x0, x1, z, low, colors, depth=8, step=2.0, seed=1, rows=5, y1=None):
    """a hillside: its crest follows f(x) and it comes towards us as it goes down to `low`; patches of colour"""
    q = np.random.default_rng(seed); xs = np.arange(x0, x1 + step, step); V, N = [], len(xs)
    for i in range(rows + 1):
        t = i / rows
        for x in xs: V.append((x + (q.uniform(-.3, .3) * step if 0 < i < rows else 0), low + (f(x) - low) * (1 - t) ** 1.15 + (q.uniform(-.05, .05) * (f(x) - low) if 0 < i < rows else 0), z + depth * t))
    g = {}
    for i in range(rows):
        for j in range(N - 1):
            p = i * N + j
            for tri in ((p, p + N, p + 1), (p + 1, p + N, p + N + 1)): g.setdefault(min(len(colors) - 1, int(q.integers(len(colors)))), []).append(tri)
    for i, f3 in g.items(): mesh(a, V, f3, colors[i], crease=40)


def wood(a, f, x0, x1, z, n, h0, h1, kinds="pine", colors=("#3fae6e", "#4fbd74", "#379a63"), snow=None, down=0.6, gap=None):
    """trees along a crest"""
    for i in range(n):
        x = x0 + (x1 - x0) * (i + a.rnd()) / n
        if gap and gap[0] < x < gap[1]: continue
        h = a.rnd(h0, h1); c = a.pick(colors); k = a.pick(kinds.split()); y = f(x) - down * a.rnd() - .2; zz = z + a.rnd(-1, 1)
        if k == "pine": a.pine(x, zz, h, c, snow=snow, y=y, tiers=4)
        elif k == "round": a.cyl(h * .05, h * .4, "#8a5a36", x, y, zz, n=6).leaves(x, y + h * .6, zz, h * .34, c, 4)
        else: a.cyl(h * .05, h * .3, "#8a5a36", x, y, zz, n=6).ball(h * .2, c, x, y + h * .56, zz, sy=2.2, n=12)
