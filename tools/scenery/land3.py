# volcano, eruption, moon, downtown, headquarters
from artkit import *

LAVA, LAVA2 = "#ff6a2a", "#ffd45a"


def cone_r(r, top, t): return r * (top + (1 - top) * (1 - t) ** 1.75)


def crater(a, x, z, r, h, rock, seed, top=.2, y=-2, rows=12, n=44, squash=.7):
    """a volcano's cone, cut off at the top, with gullies down its sides, burnt darker near the crater (`flow` paints its lava)"""
    q = np.random.default_rng(seed); ridge = q.uniform(-.5, .5, n) + np.where(np.arange(n) % 2, .5, -.5); V, G_ = [], {}
    for i in range(rows + 1):
        t = i / rows
        for j in range(n): g = j / n * math.tau; k = cone_r(r, top, t) * (1 + .1 * ridge[j] * (1 - .75 * t)) * (1 + q.uniform(-.02, .02)); V.append((x + math.cos(g) * k, y + h * (t + (q.uniform(-.03, .02) if i == rows else 0)), z + math.sin(g) * k * squash))
    for i in range(rows):
        for j in range(n):
            A, B, C, D = i * n + j, i * n + (j + 1) % n, (i + 1) * n + j, (i + 1) * n + (j + 1) % n; u = (i + ridge[j]) / rows
            G_.setdefault(shade(rock, (.94, 1.05)[j % 2] * (1.1 if u < .3 else 1 if u < .62 else .84 if u < .86 else .7)), []).extend([(A, C, B), (B, C, D)])
    G_.setdefault(shade(rock, .6), []).extend([(rows * n + j, rows * n + (j + 1) % n, len(V)) for j in range(n)]); V.append((x, y + h * .97, z))
    for c_, f in G_.items(): mesh(a, V, f, c_, 30, area=True)


def flow(L, x, r, h, seed, streams, top=.2, y=-2, size=1.0):
    """the crater's fire, and the lava that runs over its lip. streams: (where across the front, -1..1, how wide, how far down 0..1, [forks])"""
    q = np.random.default_rng(seed + 40); R = cone_r(r, top, 1); hh = R * .24; cy = y + h - hh * .98; lip = (cy - hh * .2 - y) / h
    def run(s0, w, t0, t1, heat, forks=(), drift=0.0, thin=.55):
        n = 34; ph, f = q.uniform(0, 6), q.uniform(.9, 1.5); P = []; t0 -= 0 if drift else (w * .8 - hh * .12) / h    # (from inside the pool, over its front lip)
        for i in range(n + 1):
            u = i / n; t = t0 + (t1 - t0) * u; s_ = s0 + drift * u ** .7 + .062 * (t0 - t1) * math.sin(u * math.tau * f + ph) * min(1, u * 3)
            wd = w * (1 - thin * u ** .9) * (1 + .1 * math.sin(u * 11 + ph * 2)) * (1 + .3 * max(0, u - .9) / .1) * math.sqrt(max(.2, 1 - (s_ * .85) ** 2))
            P.append((x + cone_r(r, top, t) * 1.03 * s_, y + h * t, wd, heat - .66 * u ** .85))
        L.stream(P)
        for k in range(int(9 * (t0 - t1) * size)): m = P[int(q.integers(6, n - 4))]; L.dot(m[0] + q.uniform(-.5, .5) * m[2], m[1], m[2] * .09, m[2] * .26, on=2)      # bits of crust, floating down
        for u, d, w2, end in forks: m = P[int(u * n)]; t = t0 + (t1 - t0) * u; run((m[0] - x) / (cone_r(r, top, t) * 1.03), m[2] * w2, t, end, m[3], (), d, .5)
    for k in range(5): s0 = -.72 + k * .36 + q.uniform(-.06, .06); run(s0, R * .07 * q.uniform(.8, 1.2), lip, lip - q.uniform(.08, .2), .8, (), 0, .3)     # drips over the lip
    for s0, w, t1, forks in streams: run(s0 * .78, w, lip, t1, .92, forks)
    for k in range(36): g = k / 36 * math.tau; L.dot(x + math.cos(g) * R * .84, cy + math.sin(g) * hh * .9, R * .08 * q.uniform(.7, 1.6), hh * .2, on=3)
    L.dot(x, cy, R * .88, hh, on=3); L.dot(x, cy - hh * .3, R * .74, hh * .6, .52); L.dot(x, cy - hh * .34, R * .6, hh * .44, .76); L.dot(x - R * .04, cy - hh * .36, R * .4, hh * .26, .98)


def spire(a, x, y, z, h, c, seed=0, tilt=0):
    q = np.random.default_rng(seed + 70); a.push()
    for i in range(3 + seed % 2):
        k = (1, .66, .5, .36)[i]; n = 6; r = h * .19 * k; X = (0, .22, -.21, .36)[i] * h; Z = (0, .08, .1, .16)[i] * h; V, F = [], []
        for j, (t, w) in enumerate(((0, 1), (.4, .8), (.76, .5))): V += [(X + math.cos(g) * r * w * q.uniform(.82, 1.15), h * k * t, Z + math.sin(g) * r * w) for g in np.linspace(0, math.tau, n + 1)[:-1]]
        V.append((X + r * .3, h * k, Z)); G_ = {}
        for j in range(2):
            for m in range(n): A, B, C, D = j * n + m, j * n + (m + 1) % n, (j + 1) * n + m, (j + 1) * n + (m + 1) % n; G_.setdefault(m % 3, []).extend([(A, C, B), (B, C, D)])
        for m in range(n): G_.setdefault(m % 3, []).append((2 * n + m, 3 * n, 2 * n + (m + 1) % n))
        for m, f in G_.items(): mesh(a, V, f, shade(c, (1, .88, 1.12)[m]))
    a.pop(x, y, z, tilt=tilt)


def columns(a, x, y, z, w, h, c, seed=0, rows=3):                                   # basalt: six-sided columns, side by side
    q = np.random.default_rng(seed + 5); r = .5; n = int(w / (r * 1.74))
    for j in range(rows):
        for i in range(n):
            u = (i + .5 * (j % 2)) / max(1, n - 1) * 2 - 1; H = h * (1 - .62 * abs(u) ** 1.7) * (1 - .22 * (rows - 1 - (rows - 1 - j)) ) * q.uniform(.78, 1.08)
            if H > .3: a.cyl(r * .99, H, shade(c, q.uniform(.86, 1.14)), x + u * w / 2, y, z + j * r * 1.5, n=6).cyl(r * .86, .06, shade(c, 1.3), x + u * w / 2, y + H, z + j * r * 1.5, n=6)


def veins(L, x, y, r, seed=0, n=3, h=.7):                                            # fire showing through a crust: cracks that branch and taper
    q = np.random.default_rng(seed + 9); L.melt = .05
    def crack(x0, y0, g, len_, w, deep):
        P = [(x0, y0, w, .95)]; m = 5
        for i in range(1, m + 1): g += q.uniform(-.7, .7); P.append((P[-1][0] + math.cos(g) * len_ / m, P[-1][1] + math.sin(g) * len_ / m * h, w * (1 - .8 * i / m), .95 - .5 * i / m))
        L.stream(P, .5)
        if deep: crack(*P[2][:2], g + q.uniform(.7, 1.2), len_ * .6, w * .7, deep - 1); crack(*P[3][:2], g - q.uniform(.7, 1.2), len_ * .5, w * .6, deep - 1)
    for i in range(n): g = i / n * math.tau + q.uniform(0, 1); crack(x + q.uniform(-.2, .2) * r, y + r * h * .55, g, r * 1.05, .075 * r ** .5, 1)


def fire(wild):
    R1, R2, R3 = ("#51435f", "#40344d", "#665672") if wild else ("#64546f", "#51435c", "#7b6a84")             # slate and basalt, so that the fire stands out
    H1, H2, H3 = ("#5f4c62", "#544258", "#6d5a70") if wild else ("#7d6a7e", "#6f5d72", "#8b788b")
    CONES = ([(-50, 56, 38, 3, [(-.72, 1.9, .42, ()), (-.2, 3.4, .05, [(.4, -.1, .8, .16), (.55, .09, .75, .12)]), (.36, 2, .55, ()), (.8, 2.3, .12, [(.5, -.1, .85, .3)])], .24),
              (58, 60, 42, 5, [(-.82, 2.3, .14, [(.45, .1, .85, .26)]), (-.34, 2, .56, ()), (.14, 3.6, .04, [(.36, -.1, .8, .2), (.55, .1, .75, .1)]), (.7, 2.2, .34, ())], .24), (146, 30, 24, 8, [(0, 1.8, .2, ())], .22), (-146, 32, 26, 9, [(.2, 1.8, .3, ())], .22)]
             if wild else [(34, 62, 38, 4, [(-.78, 2, .36, ()), (-.26, 3.4, .05, [(.4, .1, .8, .18), (.55, -.09, .75, .12)]), (.32, 2, .58, ()), (.78, 2.4, .12, [(.48, -.1, .85, .3)])], .24), (-82, 40, 25, 7, [(-.35, 2, .1, [(.5, .12, .8, .3)]), (.5, 1.6, .42, ())], .22), (138, 30, 20, 12, [], .22)])
    def fn(s):
        def far(a):
            q = np.random.default_rng(6 + wild)
            for i, x in enumerate(np.linspace(-150, 150, 11)): peak(a, x + q.uniform(-7, 7), -78, q.uniform(22, 34), q.uniform(13, 24), mix(R1, "#d08a90", .42), "", 2, i + 300, rough=.42, shades=(1, .9, 1.1))
            for x, r, h, sd, st, top in CONES: crater(a, x, -36, r, h, R1, sd, top)
            f = lambda x: 5.4 + 2.6 * math.sin(x / 23 + 2) + 1.5 * math.sin(x / 8); slope(a, f, -154, 154, -6, -2, [H2, shade(H2, .93), shade(H2, 1.1)], seed=4)
            for i in range(44): x = -150 + i * 7; spire(a, x + q.uniform(-2, 2), f(x) - 1.6, -5, q.uniform(3, 8), R2, i, q.uniform(-7, 7))
            f2 = lambda x: 3 + 1.7 * math.sin(x / 15 + 1) + 1 * math.sin(x / 5.6); slope(a, f2, -154, 154, 5, -2, [H1, H3, shade(H1, .94)], seed=7)
            for i in range(20): x = -148 + i * 15.4 + q.uniform(-3, 3); (columns(a, x, f2(x) - 1.8, 5, q.uniform(5, 8), q.uniform(3.4, 6), R3, i, 2) if i % 2 else spire(a, x, f2(x) - 1, 6, q.uniform(3, 5.4), R1, i + 60, q.uniform(-9, 9)))
        def lava(L):
            L.z = -36
            for x, r, h, sd, st, top in CONES: flow(L, x, r, h, sd, st, top)
        s.pic("far", far, 13.6, 0, 3, crop=(-150, 150), paint=lava)
        def falls(a):                                                              # a basalt cliff with a gap in it, and a river of lava falling through
            q = np.random.default_rng(3)
            def col(x, z, h, c, **k): a.cyl(.5, h, shade(c, q.uniform(.86, 1.14)), x, 0, z, n=6, **k).cyl(.43, .06, shade(c, 1.3), x, h, z, n=6, **k)
            for i in range(7): col(-2.6 + i * .87, -.2, q.uniform(8.5, 8.8), R2, area=True)
            for row in range(3):
                for q_ in (-1, 1):
                    for i in range(7 - row): X = 2.45 + i * .87 + .43 * (row % 2) + row * .3; col(q_ * X, -.6 + row * .8, max(1, 10.4 - row * 2.1 - i * (.95 + .15 * row) - (1.3 if i == 0 and not row else 0) + q.uniform(-.7, .7)), (R3, R1, R3)[row])
            a.ball(4.7, R2, 0, .05, 2.7, sy=.09, sz=.42, area=True)
            for i, (x, r) in enumerate(((-5.4, 1), (-4, .7), (4.6, 1.1), (6.4, .8), (-6.9, .7))): a.rock(r, R1, x, 0, 3, seed=i, area=True)
        def pour(L):
            L.melt = .2; q = np.random.default_rng(5)
            for i, x in enumerate(np.linspace(-1.75, 1.75, 9)):                         # strands, each its own length and heat
                w = q.uniform(.36, .5); L.stream([(x * (1 + .1 * u) + .06 * math.sin(u * 8 + i), 8.55 - .5 * abs(x / 1.75) ** 3 - u * 8.3, w * (1 + .16 * math.sin(u * 7 + i * 2)), (.62 if i % 3 == 1 else .46 if i % 3 == 0 else .3) + .1 * u) for u in np.linspace(0, 1, 26)], .45)
            for k in range(7): x, y = q.uniform(-1.6, 1.6), q.uniform(2, 7.4); L.dot(x, y, .07, q.uniform(.3, .6), on=2)
            L.dot(0, -.12, 4.7, .6, .36); L.dot(.1, 0, 3.6, .42, .6); L.dot(0, .1, 2.7, .32, .8)
            for x, y, w in ((-2.2, .34, .3), (-1.3, .5, .4), (-.3, .56, .44), (.8, .52, .4), (1.8, .42, .34), (2.5, .28, .22)): L.dot(x, y, w, w * .8, .98)      # where it splashes
            [L.dot(x, y, w, w * .3, on=2) for x, y, w in ((-3.4, -.2, .4), (3.2, -.24, .5), (1.9, -.4, .3), (-1.6, -.44, .34))]
        s.pic("falls", falls, 27, 0, 5, paint=pour)
        def hornito(a): crater(a, 0, 0, 2.6, 3.8, R1, 21, .3, 0, 5, 16, .8); [a.rock(r, a.pick([R1, R2, R3]), x, 0, z, seed=i) for i, (x, z, r) in enumerate(((-2.5, .9, .5), (2.4, 1, .62), (1.5, 1.8, .4), (-1.4, 1.8, .36)))]     # a small vent
        s.pic("hornito", hornito, 31, 0, 6, paint=lambda L: (setattr(L, "melt", .1), flow(L, 0, 2.6, 3.8, 21, [(-.5, .16, .5, ()), (.25, .28, .05, [(.45, .14, .8, .3)])], .3, 0, 0)))
        s.pic("basalt1", lambda a: (columns(a, 0, 0, 0, 9, 7, R3, 11, 4), a.rock(.7, R1, -4.6, 0, 2, seed=2), a.rock(.5, R2, 4.2, 0, 2.4, seed=5), a.grass(-3, 2.8, .6, "#c98a5a")), 29, -10)
        s.pic("basalt2", lambda a: (columns(a, 0, 0, 0, 6, 4.4, R3, 23, 3), a.rock(.6, R1, 3.2, 0, 1.6, seed=7), a.rock(.4, R2, 2.3, 0, 2.2, seed=8)), 30, 10)
        s.pic("spire1", lambda a: (spire(a, 0, 0, 0, 9, R1, 2, 3), spire(a, 2.8, 0, .8, 5, R2, 5, -6), spire(a, -2.4, 0, .9, 4, R2, 9, 8), a.rock(.7, R3, 1, 0, 2, seed=4)), 28)
        s.pic("spire2", lambda a: (spire(a, 0, 0, 0, 6.4, R2, 14, -5), spire(a, -2, 0, .6, 3.6, R1, 17, 7), a.rock(.8, R3, 1.4, 0, 1.2, seed=8)), 29)
        def arch(a):                                                               # what's left of a lava tube
            for i, g in enumerate(np.linspace(-.12, math.pi + .12, 17)): a.rock(1.15 + .25 * (i % 2), a.pick([R1, R2, R3]), math.cos(g) * 4, math.sin(g) * 4 - .3, 0, 1, .95, 1.1, i)
            a.ball(3.2, LAVA, 0, .05, .8, sy=.08, sz=.5, lit=True, glow=LAVA).ball(2, LAVA2, .3, .16, .9, sy=.08, sz=.5, lit=True, glow=LAVA2); [a.cone(.22, -.9, R2, x, 3.1 - abs(x) * .22, .6, 6) if False else a.pole((x, 3.3 - abs(x) * .26, .6), (x, 2.4 - abs(x) * .3, .6), .1, R2) for x in (-1.6, -.5, .7, 1.8)]
        s.pic("arch", arch, 29, 0, 5)
        def hut(a):                                                                # a measuring station, on legs
            for q in (-1, 1): [a.pole((q * 1.6, 0, z), (q * 1.3, 1.6, z * .8), .13, "#c9ced9") for z in (-1.2, 1.4)]
            a.box(3.6, 2.4, 2.8, "#fffaf0", 0, 1.6, 0, r=.2).box(3.64, .5, 2.84, "#ff6b5d", 0, 2, 0).box(3.9, .24, 3.1, "#8a93ad", 0, 4, 0).window(.8, 2.7, 1.42, 1, .8).box(.9, 1.5, .1, "#8a93ad", -.8, 1.9, 1.42); [a.box(.9, .1, .5, "#8a93ad", -.8, .3 + i * .4, 2.3 - i * .24) for i in range(4)]
            a.cyl(.07, 3, "#5a5470", -1.2, 4.2, 0, n=6).ball(.16, "#ff4b4b", -1.2, 7.2, 0, lit=True, glow="#ff8080").line([(-1.6, 6.2, 0), (-.8, 6.2, 0)], .05, "#5a5470").line([(-1.5, 5.6, 0), (-.9, 5.6, 0)], .05, "#5a5470"); a.push(); a.turned([(0, 0), (.6, .14), (.9, .42)], "#e8ebf3", n=20).pole((0, .1, 0), (0, .8, 0), .05, "#5a5470"); a.pop(1, 4.9, .3, tilt=-38); a.cyl(.08, .8, "#5a5470", 1, 4.2, .2, n=6)
            a.box(1.2, .9, .8, "#ffc928", 3, 0, .8, r=.05).cyl(.26, .1, "#fffaf0", 3, .6, 1.22, rx=90).line([(2.4, .5, .8), (1.6, .2, 1), (1.2, 1.6, .8)], .05, "#3a3a52"); a.rock(.5, R1, -2.6, 0, 1.4, seed=3)
        s.pic("hut", hut, 32, -14)
        def dead(a):
            B = "#3f2a38"; a.turned([(0, 0), (.5, 0), (.28, .5), (.22, 2.4), (0, 2.5)], B); a.line([(0, 2.2, 0), (-.5, 3.2, 0), (-.5, 4.4, 0), (-1, 5.2, 0)], .14, B).line([(0, 2.1, 0), (.6, 3, .1), (1.4, 3.6, .1), (1.6, 4.6, .1)], .13, B).line([(-.5, 3.4, 0), (-1.3, 3.9, 0), (-1.7, 3.8, 0)], .08, B).line([(.8, 3.2, .1), (1.7, 3.1, .1), (2.1, 3.5, .1)], .07, B).line([(-.5, 4.3, 0), (0, 5, 0), (0, 5.5, 0)], .07, B); a.rock(.4, R1, .7, 0, .5, seed=1)
        s.pic("dead", dead, 31)
        CR = ((-2.4, 0, 1.2), (0, .4, 1.6), (2.6, 0, 1.3), (1.3, 1.4, .7), (-1.3, 1.5, .8)); BO = ((-1.8, 0, .7), (0, .6, .5), (1.6, .1, .9), (3, .8, .4))
        s.pic("crust", lambda a: [a.rock(r, a.pick([R1, R2]), x, 0, z, 1.2, .74, 1, i, area=True) for i, (x, z, r) in enumerate(CR)], 32, paint=lambda L: [veins(L, x, -z * .09, r, i + 20, 3) for i, (x, z, r) in enumerate(CR[:3])])
        s.pic("bombs", lambda a: ([a.rock(r, R2, x, 0, z, 1.1, .8, 1, i + 40, area=True) for i, (x, z, r) in enumerate(BO)], a.grass(-.8, .8, .5, "#d98a5a"), a.grass(2.4, 1, .6, "#c97a52")), 33, paint=lambda L: [veins(L, x, -z * .09, r, i, 2) for i, (x, z, r) in enumerate(BO[:3])])
        def vent(a): [a.rock(.6, a.pick([R1, R3]), math.cos(g) * 1.5, 0, math.sin(g) * .9, seed=i) for i, g in enumerate(np.linspace(0, math.tau, 9)[:-1])]; a.ball(1.2, "#ffe06a", 0, .12, 0, sy=.18, sz=.6).ball(.8, "#5a3a48", 0, .2, 0, sy=.18, sz=.6); [a.ball(.2, "#ffe06a", x, .34, z, n=8) for x, z in ((-1.3, .9), (.9, 1), (1.7, .5), (0, 1.1))]
        s.pic("vent", vent, 33, 0, 12)
        s.pic("ridge", lambda a: [a.rock(.62 + .3 * ((i * 7) % 5) / 4, a.pick([R1, R2, R3]), -4.6 + i * .78, 0, .2 * (i % 2), 1.05, .9, 1, i + 90) for i in range(13)], 30)
    return fn


def moon(s):
    G1, G2, W, O = "#b9b6d2", "#a5a2c0", "#f6f4ff", "#ffb04a"
    def far(a):
        q = np.random.default_rng(77)
        for i, x in enumerate(np.linspace(-150, 150, 12)): peak(a, x + q.uniform(-7, 7), -58, q.uniform(24, 38), q.uniform(16, 34), "#8f8cb4", "", 2, i + 400, rough=.2, steep=1.05, shades=(1, .92, 1.1))
        f = lambda x: 8 + 3.4 * math.sin(x / 27 + 2) + 1.4 * math.sin(x / 10); slope(a, f, -154, 154, -14, -2, ["#a3a0c4", "#9a97ba", "#aeabce"], seed=4)
        pit = lambda x, y, z, r, c, c2: a.add(torus(r, r * .16, 30, 8).rotate(x=90).scale(1, .34, .3).move(x, y, z), c).ball(r * .95, c2, x, y + r * .03, z, sy=.32, sz=.05).ball(r * .7, shade(c2, .9), x + r * .06, y - r * .04, z + r * .03, sy=.26, sz=.05)
        for i, (x, r) in enumerate(((-134, 7), (-98, 4.6), (-40, 6), (6, 4.4), (46, 6.6), (110, 5), (140, 4))): y = f(x) * .52 + .2; pit(x, y, -14 + 8 * (f(x) - y) / (f(x) + 2) + 1.2, r, "#b9b6d6", "#7d7aa2")      # craters on the hill
        for x in (-70, 84):                                                        # a base on the far hill
            y = f(x) - 2; [a.dome(r, "#d9d7ee", x + d, y, -8 + e, .86).box(r * .9, r * .24, .2, "#ffe29a", x + d, y + r * .3, -8 + e + r * .92, lit=True) for d, e, r in ((0, 0, 6), (9.4, 1, 4), (-9, 1.6, 4.4))]; a.box(20, 1.8, 2, "#c3c0de", x, y, -5); a.cyl(.24, 12, "#d9d7ee", x + 14, y, -8).ball(.6, "#ff5d6c", x + 14, y + 12.4, -8, lit=True, glow="#ff8080"); [a.box(6, .24, 3, "#5a78c9", x - 16 - k * 7, y + 2.6, -6, rz=16).cyl(.16, 2.6, "#c3c0de", x - 16 - k * 7, y, -6) for k in range(3)]
        for x in (24, -114):                                                       # rockets waiting
            y = f(x) - 1; a.turned([(0, 0), (1.9, 0), (2.2, 5), (1.8, 11), (.8, 15), (0, 17)], "#e6e4f4", x, y + 1.6, -9).turned([(1.86, 10.6), (.8, 15.1), (0, 17.1)], "#ff7a6b", x, y + 1.6, -9).cyl(.8, .3, "#7cc6ee", x, y + 9.4, -7, rx=90); [a.poly([(1.6, 0), (4, -1.4), (3.8, 1.4), (1.8, 4.6)], .5, "#ff7a6b", x, y + 1.6, -9), a.poly([(-1.6, 0), (-1.8, 4.6), (-3.8, 1.4), (-4, -1.4)], .5, "#ff7a6b", x, y + 1.6, -9)]; a.box(1, 15, 1, "#8f8cb4", x + 6, y, -10); [a.box(3, .3, .5, "#8f8cb4", x + 4, y + h, -10) for h in (6, 11)]
        f2 = lambda x: 4 + 2 * math.sin(x / 18 + 4) + 1 * math.sin(x / 6.4); slope(a, f2, -154, 154, 2, -2, ["#c3c0dc", "#b9b6d4", "#cfcce6"], seed=6)
        for i in range(24): x = -148 + i * 12.8 + q.uniform(-3, 3); a.rock(q.uniform(.9, 2.2), "#a9a6c8", x, f2(x) - .8, 3, seed=i) if i % 3 else pit(x, f2(x) * .5 - .6, 2 + 8 * (f2(x) * .5 + .6) / (f2(x) + 2) + 1.2, q.uniform(1.8, 3), "#dcd9f0", "#9a97ba")
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    def port(a, x, y, z, r=.42, turn=0): a.push(); a.cyl(r * 1.25, .16, O, 0, 0, 0, rx=90, n=20).cyl(r, .2, "#bfe6ff", 0, 0, .03, rx=90, n=20, lit=True); a.pop(x, y, z, turn)
    def base(a):
        a.dome(5, W, 0, 0, 0, .9, 32); [a.line([(math.sin(g) * 5.02 * math.cos(e), 4.52 * math.sin(e), math.cos(g) * 5.02 * math.cos(e)) for e in np.linspace(0, 1.4, 9)], .08, "#cfccea") for g in np.linspace(-1.4, 1.4, 6)]; a.ring(4.62, .12, O, 0, 1.7, 0, flat=True); [port(a, math.sin(g) * 4.76, 2.5 * .8, math.cos(g) * 4.7 - .06, .5, math.degrees(g)) for g in (-.85, -.42, .85)]
        [a.ball(1.4, G2, math.sin(g) * 4.9, 0, math.cos(g) * 4.6, sy=.6, n=12) for g in np.linspace(-1.5, 1.5, 9) if abs(g) > .25]                      # moon dust heaped against the walls
        a.cyl(1.4, 3, W, 0, 1.2, 4, rx=90, n=20).box(2, 2.6, .3, "#8a88b4", 0, .1, 5.5, r=.2).box(1.3, 2.1, .34, O, 0, .1, 5.54, r=.15).box(.6, .5, .1, "#bfe6ff", 0, 1.3, 5.74, lit=True); [a.box(1.6, .16, .5, "#c3c0de", 0, .1 - i * .04, 6 + i * .4) for i in range(2)]
        for q, r in ((-1, 3.2), (1, 3.5)): x = q * 8.6; a.cyl(1.1, 5, "#e2e0f2", q * 5.6, 1.1, .4, rz=90, n=18); [a.ring(1.12, .12, "#c3c0de", 0, 0, 0) if False else a.cyl(1.2, .2, "#c3c0de", q * (4.8 + i * .7), 1.1, .4, rz=90, n=18) for i in range(3)]; a.dome(r, W, x, 0, .4, .92, 28); a.ring(r * .93, .1, "#6fb0ff" if q < 0 else "#ff7a6b", x, r * .36, .4, flat=True); [port(a, x + math.sin(g) * r * .93, r * .46, .4 + math.cos(g) * r * .93, .4, math.degrees(g)) for g in (-.5, .3)]; [a.ball(1.1, G2, x + math.sin(g) * r, 0, .4 + math.cos(g) * r * .9, sy=.6, n=12) for g in np.linspace(-1.4, 1.4, 6)]
        a.cyl(.08, 3.4, "#8a88b4", 0, 4.4, 0, n=6).ball(.2, "#ff5d6c", 0, 7.9, 0, lit=True, glow="#ff8080"); a.push(); a.turned([(0, 0), (.9, .2), (1.4, .66)], W, n=22).pole((0, .1, 0), (0, 1.1, 0), .06, "#8a88b4"); a.pop(8.6, 4.2, .4, tilt=-34); a.cyl(.12, .9, "#8a88b4", 8.6, 3.4, .4)
    s.pic("base", base, 26, 0, 7)
    def green(a):                                                                  # a greenhouse under glass
        a.cyl(4.2, .9, W, 0, 0, 0, n=32).cyl(4.25, .2, O, 0, .4, 0, n=32).cyl(3.9, .2, "#8a5a46", 0, .8, 0, n=32)
        for x, z, h, c in ((-2.2, 0, 2.2, "#5cc46a"), (-.8, .8, 1.5, "#7fd36a"), (.6, -.4, 2.8, "#4fae5a"), (2, .6, 1.8, "#6cc96a")): a.tree(x, z, h, c, y=.9)
        for i in range(9): x = -3 + i * .75; a.ball(.16, a.pick(["#ff5d6c", "#ffd23d", "#ff9d2e"]), x, 1.3 + .16 * (i % 2), 2.2 - abs(x) * .3, n=8).ball(.3, "#5cc46a", x, 1.05, 2.1 - abs(x) * .3, n=8)
        for g in np.linspace(0, math.tau, 13)[:-1]: a.line([(math.sin(g) * 4 * math.cos(e), .9 + 3.7 * math.sin(e), math.cos(g) * 4 * math.cos(e)) for e in np.linspace(0, math.pi / 2, 8)], .09, W)
        [a.ring(4 * math.cos(e), .08, W, 0, .9 + 3.7 * math.sin(e), 0, flat=True) for e in (.4, .85)]; a.ball(.3, O, 0, 4.7, 0); [a.line([(math.sin(g) * 3.7, 2.6, math.cos(g) * 3.7), (math.sin(g + .16) * 3, 3.7, math.cos(g + .16) * 3)], .06, "#ffffff") for g in (-.6, .5)]; [a.ball(1, G2, math.sin(g) * 4.3, 0, math.cos(g) * 4.1, sy=.5, n=10) for g in np.linspace(-1.5, 1.5, 7)]
    s.pic("green", green, 29, 0, 7)
    def lander(a):
        for q in (-1, 1): a.pole((q * 1.3, 2.2, .4), (q * 3, .2, .9), .13, "#c3c0de").cyl(.55, .16, "#8a88b4", q * 3, 0, .9).pole((q * 1.2, 1.4, .4), (q * 2.4, 1, .8), .08, "#c3c0de")
        a.pole((0, 2, 1), (0, .2, 2), .13, "#c3c0de").cyl(.55, .16, "#8a88b4", 0, 0, 2).turned([(.4, 0), (.9, -.7)], "#5a5880", 0, 1.6, 0)
        a.cyl(2, 1.4, "#ffc95c", 0, 1.6, 0, n=8); [a.box(.8, .5, .1, "#ffdf8f" if i % 2 else "#e6a83a", math.sin(g) * 1.86, 1.9, math.cos(g) * 1.86, ry=math.degrees(g)) for i, g in enumerate(np.linspace(-1.2, 1.2, 4))]; a.cyl(1.5, 1.9, W, 0, 3, 0, n=8, top=1.2).cyl(.9, .7, "#d5d2ea", 0, 4.9, 0, n=8); port(a, -.5, 4, 1.3, .32); port(a, .5, 4, 1.3, .32); a.cyl(.06, 1.4, "#8a88b4", .5, 5.6, 0, n=6).ball(.13, "#ff5d6c", .5, 7, 0, lit=True, glow="#ff8080"); a.push(); a.turned([(0, 0), (.5, .1), (.8, .36)], W, n=18); a.pop(-.7, 5.8, 0, tilt=30); [a.box(.8, .09, .16, "#c3c0de", .0, .3 + i * .36, 2.3 - i * .24) for i in range(4)]
    s.pic("lander", lander, 31, -8, 6)
    def rocket(a):
        a.cyl(4, .5, "#8a88b4", 0, 0, 0, n=30).cyl(3.6, .1, "#d5d2ea", 0, .5, 0, n=30); [a.box(.9, .06, .3, O, math.sin(g) * 3.1, .56, math.cos(g) * 3.1, ry=math.degrees(g)) for g in np.linspace(0, math.tau, 13)[:-1]]
        a.turned([(0, 0), (1.3, 0), (1.65, 1.6), (1.8, 4), (1.6, 7), (1.1, 9.4), (.5, 11), (0, 11.8)], W, 0, 1.6, 0, 28).turned([(1.36, 8.2), (1.12, 9.4), (.52, 11), (0, 11.9)], "#ff6b5d", 0, 1.62, 0, 28).turned([(1.78, 3), (1.83, 4), (1.8, 4.5)], "#6fb0ff", 0, 1.6, 0, 28).turned([(.6, .6), (.95, 0)], "#5a5880", 0, 1.1, 0); port(a, 0, 8, 1.62, .55); port(a, 0, 6, 1.76, .36)
        for q in (-1, 1): a.poly([(q * 1.4, 0), (q * 3, -1.4), (q * 2.9, .9), (q * 1.7, 3)][::q], .3, "#ff6b5d", 0, 2, .2)
        a.poly([(-.18, 0), (.18, 0), (.18, 3), (-.18, 3)], 1.4, "#ff6b5d", 0, 1.6, 1.8)
        a.box(.9, 12, .9, "#c3c0de", 4, 0, -1); [a.pole((3.6, k * 1.6, -.5), (4.4, k * 1.6 + 1.6, -.5), .07, "#8a88b4") for k in range(7)]; [a.box(2.4, .3, .6, "#c3c0de", 2.8, y, -.6) for y in (5, 9)]; a.ball(.22, "#ff5d6c", 4, 12.3, -1, lit=True, glow="#ff8080")
    s.pic("rocket", rocket, 27, 0, 7)
    def solar(a):
        for i in range(3):
            x = -4 + i * 4; a.cyl(.13, 2, "#c3c0de", x, 0, 0).box(1, .16, 1, "#8a88b4", x, 0, 0); a.push(); a.box(3.6, .16, 2.6, "#e2e0f2", 0, 0, 0); [a.box(.78, .06, 1.1, "#4a6fd0" if (k + j) % 2 else "#5a80e0", -1.29 + k * .86, .16, -.6 + j * 1.2) for k in range(4) for j in range(2)]; p0 = a.stack[-1]
            t = math.radians(52); R = np.array([[1, 0, 0], [0, math.cos(t), math.sin(t)], [0, -math.sin(t), math.cos(t)]])
            for p in a.m.parts[p0:]: p.v = p.v @ R
            a.pop(x, 2.2, 0)
        a.line([(-4, .3, .4), (0, .1, .7), (4, .3, .4), (6.4, .3, .6)], .07, "#5a5880").box(1, 1.2, .8, O, 6.6, 0, .4, r=.06).cyl(.12, .1, "#8fffb0", 6.6, .8, .82, rx=90, lit=True, glow="#8fffb0")
    s.pic("solar", solar, 30, 0, 5)
    def rover(a):
        [a.wheel(.62, "#5a5880", x, .62, .9, .4, "#d5d2ea") for x in (-1.7, 0, 1.7)]; a.box(4.4, .5, 1.6, "#8a88b4", 0, .9, 0, r=.1).box(1.9, 1.5, 1.7, W, .9, 1.4, 0, r=.3).box(1.2, .8, .1, "#bfe6ff", 1.1, 1.9, .86, lit=True, r=.1).box(1.94, .24, 1.74, O, .9, 1.5, 0).box(1.6, .8, 1.4, "#ffc95c", -1.2, 1.4, 0, r=.06).box(.2, .84, 1.44, "#8a88b4", -1.2, 1.4, 0).cyl(.05, 2, "#8a88b4", -.2, 1.6, -.4, n=6).ball(.12, "#ff5d6c", -.2, 3.7, -.4, lit=True, glow="#ff8080"); a.push(); a.turned([(0, 0), (.4, .1), (.64, .3)], W, n=16); a.pop(.6, 3.2, 0, tilt=-40); a.cyl(.05, .5, "#8a88b4", .6, 2.8, 0, n=6).ball(.16, "#fff3b0", 2.24, 1.4, .4, lit=True)
    s.pic("rover", rover, 33, 0, 3)
    def digger(a):
        [a.wheel(.7, "#5a5880", x, .7, .9, .4, O) for x in (-1.6, 1.6)]; a.box(4.2, .7, 1.7, O, 0, 1, 0, r=.12).box(1.6, 1.5, 1.6, W, -.4, 1.7, 0, r=.2).box(1, .8, .1, "#bfe6ff", -.4, 2.1, .82, lit=True).pole((.9, 1.7, .2), (2.8, 3.8, .2), .16, O).pole((2.8, 3.8, .2), (4, 1.7, .2), .14, "#ffc95c").poly([(-.6, 0), (.6, 0), (.8, .7), (-.7, .9)], 1.1, "#8a88b4", 4, .9, .2); a.ball(1.5, G2, 5.4, 0, .3, sy=.7, n=14).ball(.9, G1, 6.6, 0, .6, sy=.6, n=12).rock(.4, "#8f8cb4", 4.6, 0, 1.2, seed=1).rock(.3, "#8f8cb4", 6, .4, 1.4, seed=2)
    s.pic("digger", digger, 32, 0, 5)
    s.pic("tanks", lambda a: ([a.cyl(1.1, 3, c, x, .6, 0, n=22).dome(1.1, shade(c, 1.1), x, 3.6, 0, .6).cyl(1.13, .3, "#8a88b4", x, 1.6, 0, n=22) and [a.box(.2, .7, .2, "#8a88b4", x + q * .7, 0, .5) for q in (-1, 1)] for x, c in ((-2.6, W), (0, "#ffc95c"), (2.6, W))], a.line([(-2.6, 4.2, 0), (-2.6, 4.8, 0), (2.6, 4.8, 0), (2.6, 4.2, 0)], .12, "#ff7a6b"), a.line([(0, 4.3, 0), (0, 4.8, 0)], .12, "#ff7a6b"), a.crate(4.8, 0, .4, 1.1, "#d5d2ea")), 30, 0, 5)
    s.pic("dish", lambda a: (a.box(2.4, .4, 2, "#8a88b4"), a.cyl(.4, 2.6, "#c3c0de", 0, .4, 0, top=.26), a.push(), a.turned([(0, 0), (1.4, .24), (2.4, .9), (2.7, 1.3)], W, n=30), a.turned([(0, .06), (1.4, .3), (2.3, .92)], "#d5d2ea", n=30), [a.pole((math.cos(g) * 1.8, .6, math.sin(g) * 1.8), (0, 2.3, 0), .05, "#8a88b4") for g in (0, 2.1, 4.2)], a.ball(.24, "#ff7a6b", 0, 2.4, 0), a.pop(0, 3.2, 0, tilt=-42), a.box(.9, 1.2, .7, O, 1.9, 0, .5), a.line([(1.4, .6, .5), (.4, .5, .4)], .06, "#5a5880")), 31, 0, 4)
    s.pic("crates", lambda a: ([a.box(1.4, 1.2, 1.2, c, x, y, 0, r=.08).box(1.44, .24, 1.24, "#8a88b4", x, y + .5, 0) for x, y, c in ((-1.5, 0, W), (0, 0, "#ffc95c"), (-.75, 1.2, "#8fd0ff"))], a.cyl(.4, 1.3, "#ff7a6b", 1.4, 0, .3), a.cyl(.4, 1.3, W, 2.3, 0, .1)), 33, -12)
    def flag(a): a.cyl(.07, 4.4, W, 0, 0, 0, n=8).box(2.4, 1.5, .07, "#ffc928", 1.25, 2.8, 0).box(2.4, .1, .1, W, 1.25, 4.3, 0); [a.ring(.36, .1, "#ff6b5d", 1.25, 3.55, .06)]; a.line([(1.25, 4.1, .08), (1.25, 3.85, .08)], .06, "#ff6b5d").rock(.4, G2, -.3, 0, .3, seed=1).rock(.3, G2, .4, 0, .4, seed=2)
    s.pic("flag", flag, 33)
    s.pic("rocks1", lambda a: [a.rock(r, a.pick([G1, G2, "#c9c6de"]), x, 0, z, seed=i) for i, (x, z, r) in enumerate(((0, 0, 1.6), (-2, .4, .9), (1.9, .3, 1), (.9, 1.3, .5), (-1, 1.4, .4), (3, 1, .4)))], 31).pic("rocks2", lambda a: [a.rock(r, a.pick([G1, G2]), x, 0, z, 1, .9, 1, i + 9) for i, (x, z, r) in enumerate(((0, 0, 1), (-1.2, .3, .5), (1.2, .4, .6), (.3, 1, .3)))], 32)
    def hole(a): a.ring(3, .44, G1, 0, 0, 0, flat=True).ball(2.9, "#8582a8", 0, -.05, 0, sy=.07).ball(2.2, "#76739a", .1, .06, -.3, sy=.05); [a.rock(.3, G1, x, .1, z, seed=i) for i, (x, z) in enumerate(((-3.2, .8), (2.6, 2), (3.4, -.2), (-1, 3)))]
    s.pic("crater", hole, 30, 0, 20)


CITY = ["#e8a08a", "#9cc4f2", "#f3b3c6", "#a9d8cf", "#f6cfa4", "#c9bff0", "#f0dcae", "#b5d3a8"]


def tower_(a, x, z, w, h, c, kind, y=-2, d=None, win=1.5, lit=.55):
    """a tall building with setbacks. kind: 0 flat with a water tower, 1 stepped with a spire, 2 slab with fins, 3 round top, 4 slanted"""
    d = d or w * .8; dk = shade(c, .74); F = [(0, w, h)] if kind in (0, 2, 4, 5) else [(0, w, h * .56), (h * .56, w * .76, h * .26), (h * .82, w * .5, h * .18)] if kind == 1 else [(0, w, h * .84), (h * .84, w * .74, h * .16)]
    for y0, ww, hh in F:
        dd = d * ww / w; a.box(ww, hh, dd, c, x, y + y0, z).box(ww * 1.04, max(.3, h * .012), dd * 1.04, dk, x, y + y0 + hh, z)
        nx = max(2, int(ww / win / 1.5)); ny = max(1, int(hh / 2.5)); sw = ww * .86 / nx; H0 = y + y0 + hh - 1.4
        if kind == 2: [a.box(.28, hh, .3, dk, x - ww / 2 + ww * i / nx, y + y0, z + dd / 2) for i in range(nx + 1)]
        for j in range(ny):
            for i in range(nx):
                if y0 or H0 - j * 2.5 > y + 1: a.box(sw * .66, 1.4, .1, "#dff1ff" if a.rnd() < .8 else "#b9d8f2", x + (i - (nx - 1) / 2) * sw, H0 - 1.1 - j * 2.5, z + dd / 2 + .02, lit=a.rnd() < lit)
    T = y + h
    if kind == 0: [a.box(.2, 1.8, .2, "#6a5470", x + q * w * .15, T, z) for q in (-1, 1)]; a.cyl(w * .22, w * .36, "#c98a5a", x, T + 1.7, z, n=16).cone(w * .25, w * .2, "#8d5c3d", x, T + 1.7 + w * .36, z, 16).box(w * .24, 1.4, d * .3, dk, x + w * .3, T, z)
    elif kind == 1: a.cyl(w * .1, h * .06, dk, x, T, z, top=.2).cyl(.16, h * .16, "#6a5470", x, T + h * .05, z, n=8).ball(.4, "#ff5d6c", x, T + h * .22, z, lit=True, glow="#ff8080")
    elif kind == 2: a.box(w * .5, 2, d * .5, dk, x, T, z).cyl(.12, 6, "#6a5470", x - w * .16, T + 2, z).cyl(.12, 4, "#6a5470", x + w * .12, T + 2, z)
    elif kind == 3: a.dome(w * .36, shade(c, .85), x, T, z, 1).cyl(.14, 5, "#6a5470", x, T + w * .34, z).ball(.36, "#ffd23d", x, T + w * .34 + 5, z)
    elif kind == 5: a.box(w * .3, 1.6, d * .4, dk, x - w * .2, T, z).box(w * .2, 1, d * .3, "#c9ced9", x + w * .22, T, z).cyl(.1, 3, "#6a5470", x + w * .36, T, z, n=6); [a.bush(x + w * (-.02 + .1 * k), z + d * .3, w * .06, "#7fc98a", y=T) for k in range(2)]
    elif kind == 4: a.poly([(-w / 2, 0), (w / 2, 0), (-w / 2, w * .4)], d, shade(c, .86), x, T, z).poly([(-w / 2, w * .4 - .5), (-w / 2, w * .4 + .1), (w / 2, .1), (w / 2, -.5)], d + .3, dk, x, T, z)


def skyline(seed, gap=None):
    def far(a):
        q = np.random.default_rng(seed); kinds = [1, 0, 2, 4, 3]
        for z, y0, n, h0, h1, haze in ((-70, 0, 26, 30, 62, .56), (-36, 0, 24, 18, 42, .3)):
            for i in range(n):
                x = -150 + 300 * (i + .5) / n + q.uniform(-2, 2); g = 1 if gap is None else 1 - .45 * math.exp(-((x - gap) / 22) ** 2)
                tower_(a, x, z + q.uniform(-4, 4), 300 / n * q.uniform(.86, 1.2), q.uniform(h0, h1) * g, mix(CITY[int(q.integers(8))], "#b9c0ea", haze), kinds[int(q.integers(5))], d=9, win=1.9)
        for i in range(24):                                                        # houses at the front, trees between
            x = -147 + i * 12.6; w = q.uniform(9.4, 12); h = q.uniform(8, 17); tower_(a, x, 0, w, h, CITY[int(q.integers(8))], [5, 0, 4, 5, 5][int(q.integers(5))], d=7, win=1.4)
        for i in range(34): a.tree(-150 + i * 9.1 + a.rnd(-2, 2), 7, a.rnd(4, 6), a.pick(["#7fc98a", "#8fd68f", "#6cb87c"]), y=-2)
    return far


def shopfront(c, trim, floors, w, kind):
    """a town house with a shop in it. kind: 0 bakery, 1 flowers, 2 books, 3 cinema, 4 café, 5 toys"""
    def fn(a):
        H = 3.6; h = 3; d = 6; TOP = H + floors * h; A1 = {0: "#ff8a5c", 1: "#ff8fc0", 2: "#4a7fd0", 3: "#ffc928", 4: "#3fb87f", 5: "#ff5d6c"}[kind]
        a.box(w, TOP, d, c).box(w + .3, .5, d + .3, "#b9b3c4", 0, 0, 0).box(w + .4, .5, d + .4, trim, 0, H, 0).box(w + .7, .6, d + .7, trim, 0, TOP, 0).box(w + .3, .5, d + .3, shade(trim, .85), 0, TOP + .6, 0); [a.box(.4, .5, .3, trim, -w / 2 + .5 + i * (w - 1) / 7, TOP - .5, d / 2 + .2) for i in range(8)]
        for q in (-1, 1): [a.box(.5, .5, .2, trim, q * (w / 2 - .25), .6 + i * 1.02, d / 2 + .05) for i in range(int((TOP - .8) / 1.02)) if i % 2]
        a.stones(-w / 2 + 1, w / 2 - 1, H + .6, TOP - .3, d / 2 + .02, c, 14, .7, .3, .08)
        n = max(2, int(w / 2.7))
        for f in range(floors):
            for i in range(n): x = (i - (n - 1) / 2) * w / n; a.window(x, H + .8 + f * h, d / 2 + .06, 1.3, 1.7, trim, sill=trim, box="#ff8fc0" if (f + i + kind) % 3 == 0 else None)
        W = w - 1; a.box(W, 2.5, .2, shade(A1, .7), 0, .5, d / 2 + .04).box(W * .62, 2, .14, "#dff1ff", -W * .16, .8, d / 2 + .12, lit=True); a.door(W * .34, .1, d / 2 + .12, 1.3, 2.3, shade(A1, .8), trim)
        a.awning(w - .4, 1.7, A1, "#fffaf0", 0, 3.2, d / 2 + .1, 9); X = -W * .16; Z = d / 2 + .3
        if kind == 0: [a.ball(.26, a.pick(["#e0a05a", "#c98444", "#f0c07a"]), X - W * .26 + i * W * .075, 1.05 + .5 * (i % 2), Z, sx=1.3, sy=.7, n=9) for i in range(8)]; a.ring(.8, .26, "#d99a56", -W * .3, TOP - 1.9 - (floors - 1) * h * 0, d / 2 + .5) if floors < 1 else a.cyl(.1, .8, "#5a5470", w / 2 - .5, H + .9, d / 2 + .5, rx=90).ring(.5, .17, "#d99a56", w / 2 - .5, H + .2, d / 2 + .8)
        elif kind == 1: [a.cyl(.3, .6, "#c9826a", X - W * .4 + i * .82, 0, Z + .8, top=.38, n=10).bush(X - W * .4 + i * .82, Z + .8, .42, "#5cb85a", ["#ff8fc0", "#ffd23d", "#ffffff", "#b98cff", "#ff6b5d"][i % 5], y=.5) for i in range(6)]
        elif kind == 2: [a.box(.16, .6 + .2 * (i % 3), .4, a.pick(["#ff5d6c", "#ffc928", "#4a9dff", "#3fd07f", "#b98cff", "#ff9d2e"]), X - W * .28 + i * .2, .85 + (i // 15) * .95, Z - .1) for i in range(28)]
        elif kind == 3:
            a.box(w * .9, 1.8, 2, "#ff5d6c", 0, H + .2, d / 2 + .9, r=.1).box(w * .82, 1.2, .1, "#fffaf0", 0, H + .5, d / 2 + 1.94, lit=True); [a.ball(.14, "#fff0a0", -w * .43 + i * w * .86 / 14, H + y, d / 2 + 1.96, lit=True, n=7) for i in range(15) for y in (.32, 1.9)]; a.box(1.5, floors * h + 1.2, .5, "#ff5d6c", w * .36, H + 2.2, d / 2 + .5, r=.1); [a.poly([(math.sin(i * math.pi / 5) * (.6 if i % 2 == 0 else .27), math.cos(i * math.pi / 5) * (.6 if i % 2 == 0 else .27)) for i in range(10)][::-1], .2, "#ffd23d", w * .36, H + 3.4 + k * 1.7, d / 2 + .8, lit=True) for k in range(max(2, floors + 1))]; [a.box(.9, .14, .1, INK, -w * .3 + k * 1.2, H + 1.05, d / 2 + 2, r=.02) for k in range(int(w / 2))]
        elif kind == 4: [a.cyl(.06, .9, "#5a5470", x, 0, Z + 1.7, n=6).cyl(.6, .1, "#fffaf0", x, .9, Z + 1.7, n=16).box(.5, .5, .5, A1, x + .95, 0, Z + 1.6, r=.06).box(.5, .8, .1, A1, x + 1.18, .5, Z + 1.6).cyl(.13, .22, "#ff8a5c", x, 1, Z + 1.7, n=8) for x in (-w * .34, -w * .02)]; a.cyl(.6, .8, "#fffaf0", X, 1.4, Z, n=14, rx=0) if False else [a.cyl(.2, .3, "#fffaf0", X - 1 + i * .6, .85, Z, n=9) for i in range(4)]
        elif kind == 5: a.ball(.5, "#d9a066", X - 1.2, 1.3, Z).ball(.36, "#d9a066", X - 1.2, 2, Z); [a.ball(.14, "#d9a066", X - 1.2 + q * .28, 2.3, Z, n=8) for q in (-1, 1)]; [a.box(.5, .5, .5, a.pick(["#ff5d6c", "#ffc928", "#4a9dff"]), X + .1 + (i % 2) * .56, .85 + (i // 2) * .5, Z) for i in range(4)]; a.ball(.35, "#4a9dff", X + 1.6, 1.2, Z)
        if floors > 1: [a.box(.2, 1.4, .2, "#6a5470", -w * .2 + q * .8, TOP + 1.1, 0) for q in (-1, 1)]; a.cyl(1.3, 2, "#c98a5a", -w * .2, TOP + 2.4, 0, n=18).cone(1.5, 1, "#8d5c3d", -w * .2, TOP + 4.4, 0, 18).ring(1.33, .06, "#5a5470", -w * .2, TOP + 3, 0, flat=True).ring(1.33, .06, "#5a5470", -w * .2, TOP + 3.8, 0, flat=True)
        else: a.chimney(-w * .3, TOP + .8, 0, 1.6, 1, "#c9826a").box(1.8, 1, 1.4, "#c9ced9", w * .2, TOP + 1.1, 0)
        a.cyl(.05, 2.2, "#5a5470", w * .3, TOP + 1.1, -.5, n=6).line([(w * .3 - .5, TOP + 3, -.5), (w * .3 + .5, TOP + 3, -.5)], .04, "#5a5470").line([(w * .3 - .35, TOP + 2.6, -.5), (w * .3 + .35, TOP + 2.6, -.5)], .04, "#5a5470")
    return fn


def car_(c, kind=0):
    def fn(a):
        if kind == 2:                                                              # a bus on two floors
            a.box(8.4, 4.9, 2.4, c, 0, .6, 0, r=.35).box(8.44, .3, 2.44, "#fffaf0", 0, 2.7, 0); [a.box(1.02, 1.1, .1, "#cfeaff", -3.3 + i * 1.32, y, 1.2, lit=True, r=.06) for i in range(6) for y in (1.5, 3.6)]; a.box(.9, 2, .1, "#5a5470", 3.3, .8, 1.22); [a.wheel(.62, "#33304a", x, .62, 1.1, .3) for x in (-2.6, 2.4)]; a.ball(.18, "#fff3b0", 4.14, 1.2, .7, lit=True); return
        a.box(4.4, 1, 2, c, 0, .55, 0, r=.25).poly([(-1.5, 0), (1.35, 0), (.8, 1), (-1, 1)], 1.76, c, -.1, 1.5, 0).poly([(-1.25, .1), (-.2, .1), (-.2, .84), (-.86, .84)], 1.8, "#cfeaff", -.1, 1.5, 0, lit=True).poly([(-.05, .1), (1.05, .1), (.66, .84), (-.05, .84)], 1.8, "#cfeaff", -.1, 1.5, 0, lit=True).box(4.5, .2, 2.02, "#e8ebf3", 0, .6, 0, r=.06).ball(.17, "#fff3b0", 2.14, 1.1, .66, sx=.6, lit=True).box(.1, .24, .4, "#ff5d6c", -2.2, 1, .66).box(.4, .08, .06, "#5a5470", -.8, 1.25, 1).box(.4, .08, .06, "#5a5470", .5, 1.25, 1); [a.wheel(.5, "#33304a", x, .5, .86, .3) for x in (-1.36, 1.36)]
        if kind == 1: a.box(.9, .36, .5, "#fff3b0", -.2, 2.5, 0, r=.08, lit=True); [a.box(.26, .26, .04, INK if i % 2 else "#fffaf0", -1.9 + i * .26, 1.3, 1.01) for i in range(15)]
    return fn


def downtown(s):
    s.pic("far", skyline(31, 4), 13.6, 0, 3, crop=(-150, 150))
    for i, (c, t, f, w, k) in enumerate((("#f0a08a", "#fff3dc", 2, 9, 0), ("#fff0d0", "#7fb08f", 1, 8, 1), ("#9cc4f2", "#fffaf0", 2, 9, 2), ("#e0b0d8", "#fffaf0", 1, 11, 3), ("#a9d8bf", "#fff3dc", 2, 9.4, 4), ("#ffd68a", "#fffaf0", 1, 8.4, 5))): s.pic(f"shop{i + 1}", shopfront(c, t, f, w, k), 27, 14 * (-1) ** i, 4)
    def clock(a):                                                                  # a clock tower
        a.box(6, 2, 6, "#e6d2b4").box(5, 15, 5, "#f0a08a", 0, 2, 0); [a.box(.7, 15, 5.2, "#fff3dc", q * 2.2, 2, 0) for q in (-1, 1)]; [a.window(0, 4 + i * 3.4, 2.56, 1.3, 2, "#fff3dc", sill="#fff3dc") for i in range(3)]; a.box(6, .7, 6, "#fff3dc", 0, 17, 0).box(5.2, 4.8, 5.2, "#f6b8a2", 0, 17.7, 0).cyl(1.9, .2, "#fff3dc", 0, 20, 2.6, rx=90, n=28).cyl(1.6, .3, "#ffffff", 0, 20, 2.6, rx=90, n=28, lit=True); [a.box(.12, .3, .1, INK, math.sin(g) * 1.32, 19.85 + math.cos(g) * 1.32, 2.78, rz=-math.degrees(g)) for g in np.linspace(0, math.tau, 13)[:-1]]; a.pole((0, 20, 2.8), (.7, 20.7, 2.8), .09, INK).pole((0, 20, 2.8), (-.3, 21.2, 2.8), .07, INK)
        a.box(6.2, .6, 6.2, "#fff3dc", 0, 22.5, 0); a.turned([(3.9, 0), (3, 1), (1, 4), (.3, 6), (0, 6.2)], "#5fae9a", 0, 23.1, 0, 4) if False else a.cone(4.2, 6, "#5fae9a", 0, 23.1, 0, 4, ry=45); [a.cone(.6, 1.8, "#5fae9a", q * 2.7, 23.1, 2.7, 4, ry=45) for q in (-1, 1)]; a.cyl(.1, 1.6, "#5a5470", 0, 29, 0, n=6).ball(.3, "#ffd23d", 0, 30.8, 0); a.door(0, 0, 3.05, 1.8, 2.8, "#8a5a36", "#fff3dc", True)
    s.pic("clock", clock, 21, -14, 4)
    s.pic("taxi", car_("#ffc928", 1), 32).pic("car1", car_("#ff6b6b"), 32).pic("car2", car_("#4aa3ff"), 32).pic("car3", car_("#7bd88f"), 32).pic("bus", car_("#ff5d5d", 2), 30)
    street(s)
    s.pic("rail", lambda a: ([a.cyl(.1, 1.3, "#6a6490", -4.4 + i * 1.1, 0, 0, n=8).ball(.15, "#8a84b0", -4.4 + i * 1.1, 1.4, 0, n=8) for i in range(9)], [a.cyl(.06, 9, "#6a6490", 0, y, 0, rz=90, n=6) for y in (.35, .8, 1.2)], a.box(9.2, .6, .7, "#fff3dc", 0, 0, .8, r=.05), [a.bush(-3.9 + i * 1.12, .8, .5, "#5cb85a", ["#ff8fc0", "#ffd23d", "#ffffff"][i % 3], y=.4) for i in range(8)]), 30)


def street(s):                                                                     # what stands on the pavement
    def tree(a): a.box(2, .7, 2, "#fff3dc").box(1.7, .1, 1.7, "#8a5a46", 0, .7, 0).tree(0, 0, 6, "#6cc96a", y=.7); [a.flower(x, .7, .5, "#ff8fc0", y=.7) for x in (-.6, .2, .7)]
    s.pic("tree", tree, 30)
    s.pic("lamp", lambda a: (a.cyl(.34, .5, "#4b4763"), a.cyl(.13, 5, "#4b4763", 0, .4, 0), a.box(2.4, .12, .12, "#4b4763", 0, 5.2, 0), [a.ball(.36, "#fff0a8", q * 1.1, 4.8, 0, lit=True).cone(.4, .3, "#4b4763", q * 1.1, 5.05, 0, 10) for q in (-1, 1)], a.bush(0, .1, .5, "#5cb85a", "#ff8fc0", y=3.6)), 31)
    s.pic("bench", lambda a: ([a.box(3.2, .12, .22, "#c48d55", 0, .75, -.2 + i * .28) for i in range(3)], [a.box(3.2, .2, .1, "#c48d55", 0, 1.1 + i * .32, -.4) for i in range(3)], [a.box(.14, 1.9, .14, "#4b4763", q * 1.4, 0, -.36).box(.14, .75, .14, "#4b4763", q * 1.4, 0, .4) for q in (-1, 1)], a.cyl(.42, 1.2, "#5fae7f", 2.6, 0, .1), a.cyl(.46, .16, "#4b4763", 2.6, 1.2, .1)), 32, -10)
    s.pic("hydrant", lambda a: (a.cyl(.36, 1, "#ff5d5d"), a.dome(.36, "#ff5d5d", 0, 1, 0), a.cyl(.44, .14, "#e03e4a", 0, .9, 0), a.cyl(.14, 1.1, "#ffd23d", 0, .66, 0, rz=90), a.cyl(.42, .16, "#e03e4a"), a.box(.9, 1.4, .8, "#4a7fd0", 1.6, .3, 0, r=.1), a.cyl(.45, .8, "#4a7fd0", 1.6, 1.7, 0, rx=90), a.box(.6, .1, .1, "#fffaf0", 1.6, 1.6, .42), [a.box(.1, .3, .1, "#4b4763", 1.6 + q * .35, 0, 0) for q in (-1, 1)]), 33)
    def kiosk(a): a.cyl(1.7, 3, "#4fae8a", n=8).cyl(1.75, .5, "#fffaf0", 0, 0, 0, n=8).box(1.8, 1.1, .3, "#5a4a5a", 0, 1.4, 1.5, lit=True).box(2.2, .16, .8, "#fffaf0", 0, 1.2, 1.8); [a.box(.36, .5, .06, ["#ff5d6c", "#ffc928", "#4a9dff", "#ff8fc0"][i % 4], -.72 + i * .48, 1.5, 1.7) for i in range(4)]; a.awning(2.6, 1.4, "#ff6b5d", "#fffaf0", 0, 2.9, 1.3, 6).turned([(2.2, 0), (1.9, .5), (.6, 1.2), (0, 1.8)], "#3f8f70", 0, 3, 0, 8).ball(.24, "#ffd23d", 0, 4.9, 0)
    s.pic("kiosk", kiosk, 32, 0, 4)
    def cart(a): a.box(2.8, 1.2, 1.4, "#ffc928", 0, .7, 0, r=.08).box(2.84, .3, 1.44, "#ff5d5d", 0, 1.1, 0).box(3, .12, 1.6, "#e8ebf3", 0, 1.9, 0).wheel(.5, "#4b4763", -.9, .5, .75, .16).wheel(.5, "#4b4763", .9, .5, .75, .16).cyl(.06, 2.4, "#8a5a36", 0, 2, 0, n=6); [mesh(a, [(0, 5, 0), (math.sin(g) * 1.9, 4.1, math.cos(g) * 1.9), (math.sin(g + .63) * 1.9, 4.1, math.cos(g + .63) * 1.9)], [(0, 1, 2), (0, 2, 1)], "#ff5d5d" if i % 2 else "#fffaf0") for i, g in enumerate(np.linspace(0, math.tau, 11)[:-1])]; [a.cyl(.13, .9, "#c9704a", -.7 + i * .6, 2.16, .4, rz=90, n=8).cyl(.18, .8, "#f0c07a", -.7 + i * .6, 2.06, .5, rz=90, n=8) for i in range(3)]
    s.pic("cart", cart, 32, -10)
    def signal(a): a.cyl(.3, .4, "#4b4763").cyl(.12, 4.4, "#4b4763", 0, .3, 0).box(.9, 2.3, .6, "#4b4763", 0, 3.6, .1, r=.12); [a.cyl(.27, .14, c, 0, 5.5 - i * .68, .42, rx=90, lit=i == 2, glow=c) for i, c in enumerate(("#ff5d5d", "#ffc928", "#4fe08a"))]
    s.pic("signal", signal, 32)
    def fountain(a): a.cyl(3.4, .8, "#e6dcea", n=32).cyl(3.1, .1, "#7cc6ee", 0, .76, 0, n=32).cyl(.6, 1.8, "#e6dcea", 0, .7, 0, n=16).turned([(.3, 0), (1.7, .5), (1.8, .8), (1.5, .8)], "#e6dcea", 0, 2.3, 0).cyl(1.5, .1, "#7cc6ee", 0, 2.96, 0).cyl(.3, 1, "#e6dcea", 0, 3, 0).ball(.4, "#ffd23d", 0, 4.3, 0); [a.line([(math.sin(g) * .2, 4.4, math.cos(g) * .2), (math.sin(g) * .8, 4.9, math.cos(g) * .8), (math.sin(g) * 1.5, 4.2, math.cos(g) * 1.5), (math.sin(g) * 1.8, 2.8, math.cos(g) * 1.8), (math.sin(g) * 2, .9, math.cos(g) * 2)], .07, "#ffffff") for g in np.linspace(0, math.tau, 11)[:-1]]
    s.pic("fountain", fountain, 31, 0, 8)


def headquarters(s):
    Y, R, W, K = "#ffc928", "#ff5d6c", "#fffaf0", "#4b4763"
    s.pic("far", skyline(57, 9), 13.6, 0, 3, crop=(-150, 150))
    def claw(a, x, y, z, k=1):
        a.push(); a.box(3.4, 1.5, 2.4, Y, 0, 2.6, 0, r=.2).box(3.44, .3, 2.44, K, 0, 2.9, 0).cyl(.5, 1, K, 0, 4, 0)
        for q in (-1, 1): a.line([(q * 1, 2.7, 0), (q * 2.3, 1.7, 0), (q * 2.3, .2, 0), (q * 1.2, -1, 0)], .36, "#e8ebf3", n=10).ball(.46, K, q * 1, 2.7, 0, n=12).ball(.4, K, q * 2.3, 1.7, 0, n=12)
        a.pop(x, y, z, scale=k)
    def hq(a):                                                                     # the head office: a claw on the roof, holding a crate
        a.box(26, 11, 14, "#fff3dc", 0, 0, 1).box(26.6, .8, 14.6, R, 0, 11, 1).box(26.2, 1, 14.2, "#c9bfd4", 0, 0, 1); [a.box(1, 10, .6, "#ffe3a0", -12.4 + i * 4.13, 1, 8) for i in range(7)]; [a.box(3, 7, .2, "#cfeaff", -10.3 + i * 4.13, 2.6, 8.06, lit=True).box(.14, 7, .3, W, -10.3 + i * 4.13, 2.6, 8.1).box(3, .14, .3, W, -10.3 + i * 4.13, 6, 8.1) for i in range(6) if i not in (2, 3)]
        a.box(8, .6, 4, R, 0, 5.6, 9.4, r=.1); [a.cyl(.26, 5.4, W, q * 3.4, .2, 10.8) for q in (-1, 1)]; a.box(6.6, 5, .3, "#8ec9ee", 0, .3, 8.1, lit=True); [a.box(.16, 5, .4, W, x, .3, 8.16) for x in (-3.2, -1.1, 1.1, 3.2)]; [a.box(9 - i * .8, .24, 1, "#e6dcea", 0, .02 + i * .22, 10.6 - i * .7) for i in range(3)]
        w, h = 17, 38; y0 = 11; a.box(w, h, 11, Y, 0, y0, 0); [a.box(.9, h, 11.4, "#ffe08a", q * (w / 2 - .4), y0, 0) for q in (-1, 1)]
        for j in range(9):
            for i in range(6):
                if j == 7 or j == 8 and False: continue
                a.box(1.9, 2.4, .2, "#dff1ff" if (i * 3 + j) % 5 else "#b9dcf5", -6.1 + i * 2.44, y0 + 1.4 + j * 3.5, 5.5, lit=a.rnd() < .6).box(2.1, .24, .4, "#e6a52a", -6.1 + i * 2.44, y0 + 1.1 + j * 3.5, 5.56)
        a.box(w + 1.4, 6.4, 12, R, 0, y0 + h - 12.6, 0, r=.1).box(w + 1.6, .5, 12.2, W, 0, y0 + h - 12.8, 0).box(w + 1.6, .5, 12.2, W, 0, y0 + h - 6.4, 0); a.box(w + 1, 1, 12, "#e6a52a", 0, y0 + h, 0); T = y0 + h + 1
        [a.box(.14, 1.1, .14, W, -w / 2 + i * w / 12, T, 5.8) for i in range(13)]; a.box(w, .14, .14, W, 0, T + 1.1, 5.8)
        for q in (-1, 1): a.pole((-5.6 + q * 1, T, 0), (-5.6 + q * .7, T + 11, 0), .24, K); [a.pole((-6.5, T + i * 1.8, 0), (-4.7, T + i * 1.8 + 1.8, 0), .12, K) for i in range(6)]
        a.box(17, 1.3, 1.6, "#ff9d2e", .6, T + 11, 0); [a.pole((-7 + i * 1.6, T + 11.1, .84), (-6.2 + i * 1.6, T + 12.2, .84), .1, W) for i in range(10)]; a.pole((-5.6, T + 14.6, 0), (6, T + 12.3, 0), .1, K).cyl(.3, 3, K, -5.6, T + 12, 0).cyl(.14, 3.4, K, 5, T + 7.8, 0); claw(a, 5, T + 3.4, 0, .95); a.crate(5, T + 1.8, 0, 2.6); a.ball(.4, "#ff5d5d", -5.6, T + 15.2, 0, lit=True, glow="#ff8080"); a.box(2.4, 2, 2, "#c9ced9", 0, T, 0).box(2, 1.4, 1.6, "#c9ced9", -2.4, T, 2)
    s.pic("hq", hq, 17.4, -8, 3)
    def hangar(a):                                                                 # where the pieces wait
        a.box(16, 6, 9, "#8fb4e8"); [a.box(.3, 6, 9.1, "#7aa0d6", -7.8 + i * 1.2, 0, 0) for i in range(14)]; pts = [(8.4 * math.cos(g), 3 * math.sin(g)) for g in np.linspace(0, math.pi, 15)]; a.poly(pts, 9.6, R, 0, 6, 0).poly([(x * .92, y * .86) for x, y in pts], 9.7, "#cfe0f8", 0, 6, 0); a.box(9.6, 5.2, .2, "#5a5470", -1.4, 0, 4.5).box(4.6, 5.1, .3, W, 4.8, 0, 4.7); [a.box(4.5, .1, .36, "#c9ced9", 4.8, .8 + i * .8, 4.7) for i in range(6)]
        for x, y, w, h, c in ((-5.2, 0, 2, 1.4, R), (-3, 0, 1.6, 2.6, Y), (-1.2, 0, 1.4, 1.4, "#3fd07f"), (.8, 0, 2, .9, "#4a9dff"), (-5.2, 1.4, 1.2, 1.2, "#b98cff"), (.8, .9, 1.2, 1.6, "#ff9d2e"), (-1.2, 1.4, 1.4, 1, "#ff8fc0")): a.box(w, h, .6, c, x, y, 4.6, r=.06)
        a.cyl(1.2, .2, Y, 0, 7.4, 4.86, rx=90, n=24).cyl(1, .1, W, 0, 7.4, 5, rx=90, n=24).line([(0, 8, 5.1), (0, 7.6, 5.1), (-.5, 7.3, 5.1), (-.25, 6.9, 5.1)], .1, K).line([(0, 7.6, 5.1), (.5, 7.3, 5.1), (.25, 6.9, 5.1)], .1, K); a.lamp(-8.6, 4.4, 5); a.barrel(8.4, 0, 4, .6, 1.5, "#4a9dff", "#2f6fc4").barrel(9.6, 0, 3.6, .6, 1.5, R, "#c94a52")
    s.pic("hangar", hangar, 27, -12, 4)
    def truck(a):
        a.box(5, 2.8, 2.3, Y, -1.3, 1, 0, r=.1).box(5.04, .4, 2.34, R, -1.3, 1.5, 0).box(2, 2.2, 2.2, R, 2.5, .8, 0, r=.25).box(1, .9, .1, "#cfeaff", 2.8, 1.9, 1.1, lit=True, r=.06).box(.1, .8, 1.7, "#cfeaff", 3.5, 1.9, 0).box(7.4, .4, 2, K, 0, .6, 0).ball(.18, "#fff3b0", 3.5, 1.2, .7, lit=True); [a.wheel(.56, "#33304a", x, .56, 1, .3) for x in (-2.8, -1.4, 2.4)]; a.cyl(.8, .1, W, -1.3, 2.7, 1.18, rx=90, n=20).line([(-1.3, 3.2, 1.26), (-1.3, 2.9, 1.26), (-1.7, 2.6, 1.26), (-1.5, 2.3, 1.26)], .08, K).line([(-1.3, 2.9, 1.26), (-.9, 2.6, 1.26), (-1.1, 2.3, 1.26)], .08, K)
    s.pic("truck", truck, 32, 0, 3)
    def pad(a):
        a.cyl(5, 1, "#8d8aa2", n=36).cyl(4.6, .1, "#6f6c88", 0, 1, 0, n=36).ring(3.9, .13, Y, 0, 1.1, 0, flat=True); [a.box(.5, .06, 3, W, q * .9, 1.1, 0) for q in (-1, 1)]; a.box(1.6, .06, .5, W, 0, 1.1, 0); [a.ball(.17, Y, math.sin(g) * 4.75, 1.14, math.cos(g) * 4.75, lit=True, n=8) for g in np.linspace(0, math.tau, 17)[:-1]]; [a.box(1.4, .25, .5, "#a9a6bc", 5.2, .75 - i * .25, 1 + i * .5) for i in range(3)]; a.cyl(.09, 3.4, W, -5.6, 0, 0, n=8); [a.push() and a.cyl(.44 - i * .07, .5, R if i % 2 == 0 else W, 0, 0, 0, top=.38 - i * .07, n=12).pop(-5.4 + i * .48, 3.2, 0, tilt=-95) for i in range(4)]
    s.pic("pad", pad, 29, 0, 14)
    def boxes(a): [a.box(6, 2.5, 2.4, c, x, y, 0, r=.04) and [a.box(.14, 2.3, .1, shade(c, .82), x - 2.7 + k * .54, y + .1, 1.22) for k in range(11)] for x, y, c in ((0, 0, "#4a9dff"), (6.4, 0, R), (2, 2.55, Y))]; a.crate(-4, 0, .6, 1.4).crate(-4.1, 1.4, .6, 1.1, "#c48d55", 14)
    s.pic("boxes", boxes, 29, -8)
    def yard(a):                                                                   # finished pieces, stacked for delivery
        for x, y, w, h, c in ((-3.4, 0, 3, 1, R), (-3.4, 1, 1, 2, "#4a9dff"), (-2.2, 1, 1.2, 1, Y), (0, 0, 1.2, 3.2, "#3fd07f"), (1.6, 0, 1.6, 1.6, "#b98cff"), (3.6, 0, 2, 1, "#ff9d2e"), (1.6, 1.6, 2.2, .8, "#ff8fc0"), (3.6, 1, 1, 1, "#4a9dff")): a.box(w, h, 1.2, c, x, y, 0, r=.08); [a.cyl(.16, .1, shade(c, 1.4), x - w / 2 + .5 + k, y + h - .4, .62, rx=90, n=9) for k in range(int(w))]
        a.box(10, .24, 1.8, "#c48d55", 0, -.2, 0)
    s.pic("pieces", yard, 32, -10)
    def topiary(a): a.box(1.8, 1.1, 1.6, "#fff3dc", r=.05).box(1.9, .24, 1.7, R, 0, .9, 0).cyl(.15, 1.4, "#8a5a36", 0, 1.1, 0).ball(1.1, "#5cb85a", 0, 3, 0); [a.ball(.42, a.pick(["#6cc96a", "#54ae54"]), math.sin(g) * .9 * math.cos(e), 3 + math.sin(e) * .9, math.cos(g) * .9 * math.cos(e), n=9) for g in np.linspace(-1.4, 1.4, 5) for e in (-.5, .2, .9)]; a.ball(.6, "#5cb85a", 0, 4.5, 0)
    s.pic("topiary", topiary, 32)
    s.pic("banner", lambda a: (a.cyl(.4, .4, K), a.cyl(.1, 6.4, W, 0, .3, 0, n=8), a.ball(.22, Y, 0, 6.8, 0), a.box(1.6, 4, .08, R, .95, 2.4, 0), a.box(1.6, .3, .1, Y, .95, 2.7, 0), a.cyl(.56, .12, W, .95, 4.6, .04, rx=90, n=18), a.line([(.95, 5, .14), (.95, 4.75, .14), (.65, 4.5, .14), (.8, 4.25, .14)], .06, K), a.line([(.95, 4.75, .14), (1.25, 4.5, .14), (1.1, 4.25, .14)], .06, K)), 32)
    street(s)
    s.pic("rail", lambda a: ([a.box(.24, 1.4, .24, Y if i % 2 else K, -4 + i * 2, 0, 0) for i in range(5)], a.box(8.8, .3, .14, Y, 0, .95, .1), [a.box(.36, .32, .16, K, -4 + i * .8, .95, .11) for i in range(11)], a.box(8.8, .14, .12, W, 0, .45, .1)), 30)
    s.pic("taxi", car_("#ffc928", 1), 32).pic("car1", car_("#ff6b6b"), 32).pic("car2", car_("#4aa3ff"), 32)


SHEETS = {"volcano": fire(False), "eruption": fire(True), "moon": moon, "downtown": downtown, "headquarters": headquarters}
