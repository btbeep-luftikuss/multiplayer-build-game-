# desert, canyon, camp, candy, toys
from artkit import *
from land1 import cottage

SAND = ["#f7dfa6", "#f0d193", "#fce9ba"]


def butte(a, x, y, z, w, h, seed=0, kind="butte", L=("#f0a468", "#ea9358", "#d97b45", "#f4b37a", "#cf6f3d"), apron="#e39a66", d=.6):
    """Monument Valley: a sloping apron of red shale, a sheer cliff in layers, a thin cap"""
    q = np.random.default_rng(seed + 31); n = 22; ridge = q.uniform(-1, 1, n) * .07 + np.where(np.arange(n) % 2, .045, -.045)
    hs = [0, .1, .24, .36] + sorted(list(np.linspace(.4, .93, 7) + q.uniform(-.02, .02, 7))) + [.95, 1.0]; k = {"butte": .5, "mesa": .74, "spire": .2}[kind]; V, G_ = [], {}
    for i, t in enumerate(hs):
        r = (1 - (1 - k) * (t / .36) ** .8) if t <= .36 else k * (1 - .1 * (t - .36)) * (1.05 if t in (.95, 1.0) else 1 + .035 * (-1) ** i)
        for j in range(n): g = j / n * math.tau; R = w / 2 * r * (1 + ridge[j] * (.5 if t < .3 else 1)); V.append((x + math.copysign(abs(math.cos(g)) ** .8, math.cos(g)) * R, y + h * (t + (q.uniform(-.012, .012) if 0 < i < len(hs) - 2 else 0)), z + math.copysign(abs(math.sin(g)) ** .8, math.sin(g)) * R * d))
    c = len(V); V.append((x, y + h * 1.004, z))
    for i in range(len(hs) - 1):
        for j in range(n):
            A, B, C, D = i * n + j, i * n + (j + 1) % n, (i + 1) * n + j, (i + 1) * n + (j + 1) % n; col = shade(apron, (1, .92, 1.07)[(j * 7 + i) % 3]) if i < 3 else shade(L[(i + seed) % len(L)], (1, .9, 1.06)[(j * 5) % 3]) if i < len(hs) - 2 else shade(L[3], 1.06)
            G_.setdefault(col, []).extend([(A, C, B), (B, C, D)])
    G_.setdefault(shade(L[3], 1.14), []).extend([((len(hs) - 1) * n + j, c, (len(hs) - 1) * n + (j + 1) % n) for j in range(n)])
    for col, f in G_.items(): mesh(a, V, f, col)


def pyramid(a, x, y, z, w, h, c="#f0cd8c", rows=14, cap="#fff0c0"):
    for i in range(rows): t = i / rows; k = w * (1 - t); a.box(k, h / rows * 1.02, k * .9, shade(c, 1 if i % 2 else .95) if t < .8 else cap, x, y + h * t, z, ry=33)


def tent_(a, x, z, w, h, d, c, trim="#fff3dc", light=True):
    a.gable(w, h, d, c, x, 0, z, trim=trim, over=.03); a.poly([(-w * .27, 0), (w * .27, 0), (0, h * .78)], .1, "#ffd98a" if light else "#6a4a5a", x, 0, z + d / 2 + .1, lit=light, glow="#ffcf6a").poly([(-w * .3, 0), (-w * .13, 0), (0, h * .8)], .2, shade(c, .82), x, 0, z + d / 2 + .1).poly([(w * .3, 0), (0, h * .8), (w * .13, 0)], .2, shade(c, .82), x, 0, z + d / 2 + .1)
    [a.pole((x + q * w * .36, h * .3, z + d / 2), (x + q * w * .66, 0, z + d / 2 + .8), .035, "#fffaf0", n=5).cyl(.06, .3, "#8a5a36", x + q * w * .66, 0, z + d / 2 + .8, n=6) for q in (-1, 1)]; a.cyl(.06, h * .2, "#8a5a36", x, h * .98, z + d / 2, n=6)


def desert(s):
    def far(a):
        q = np.random.default_rng(16)
        for i, x in enumerate(np.linspace(-150, 150, 9)): butte(a, x + q.uniform(-8, 8), -2, -70, q.uniform(26, 44), q.uniform(16, 27), i, "mesa" if i % 2 else "butte", [mix(c, "#f2d8c8", .5) for c in ("#f0a468", "#ea9358", "#d97b45", "#f4b37a", "#cf6f3d")], "#f0cfa6")
        for x, w, h, z in ((-64, 56, 40, -40), (-20, 34, 24, -32), (70, 62, 46, -40), (112, 28, 20, -30)): pyramid(a, x, 0, z, w, h)
        f = lambda x: 7 + 4.4 * math.sin(x / 25 + 1) + 1.8 * abs(math.sin(x / 11)); slope(a, f, -154, 154, -10, -2, ["#f3d598", "#ecca8a", "#f9e0ab"], seed=4)
        for x in (-116, -100, -36, 24, 38, 134): y = f(x) - 1; [a.palm(x + d, -9, h, l, "#6fb870", y=y) for d, h, l in ((-3, 8, -.2), (0, 10, .1), (3.4, 7, .3))]
        for i, x in enumerate((-134, -84, 6, 52, 98)):                             # white villages in the dunes
            y = f(x) - 2.4
            for k in range(5): w, h = q.uniform(3.4, 5), q.uniform(3, 6); X = x + (k - 2) * 4.2; a.box(w, h, 4, a.pick(["#fff6e4", "#ffe9c8", "#fbdcb4"]), X, y, -7); a.box(.8, 1, .1, "#7a96c0", X, y + h * .55, -4.94, lit=True); (a.dome(w * .42, "#6fc0d8" if k == 2 else "#fff6e4", X, y + h, -7) if k % 2 == 0 else a.crenels(w, X, y + h, -7, 4, "#fff0d8", .7, .5, .4))
        f2 = lambda x: 3.6 + 2.6 * math.sin(x / 17 + 3) + 1.2 * abs(math.sin(x / 7)); slope(a, f2, -154, 154, 3, -2, SAND, seed=6)
        for i in range(26): x = -148 + i * 11.9 + q.uniform(-3, 3); a.cactus(x, 4, q.uniform(2.6, 4.6), "#6aae78", y=f2(x) - .6) if i % 3 else a.rock(q.uniform(1, 1.8), "#d9a878", x, f2(x) - .6, 4, seed=i)
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    def dome_(a):                                                                  # the observatory, without its dome
        a.cyl(5, .6, "#d9c49a", n=34).cyl(4.3, 4.8, "#fffaf0", 0, .6, 0, n=34).cyl(4.5, .5, "#4a9dff", 0, 5, 0, n=34).cyl(4.4, .3, "#d9c49a", 0, .9, 0, n=34); [a.box(.9, 1.5, .2, "#cfeaff", math.sin(g) * 4.26, 2.4, math.cos(g) * 4.26, ry=math.degrees(g), lit=True).box(1.2, .2, .4, "#4a9dff", math.sin(g) * 4.3, 2.2, math.cos(g) * 4.3, ry=math.degrees(g)) for g in (-1, -.52, .52, 1)]; a.door(0, .6, 4.32, 1.4, 2.4, "#c9743c", "#4a9dff", True); [a.box(2.4 - i * .3, .22, .5, "#e6d2a8", 0, .02 + i * .2, 5.5 - i * .34) for i in range(3)]; a.box(5, 3, 4, "#ffeccb", -6, 0, -.6).box(5.4, .3, 4.4, "#4a9dff", -6, 3, -.6).window(-6.4, 1.1, 1.46, 1.2, 1.1).cactus(7, 1, 2.6).rock(.7, "#d9a878", 5.8, 0, 1.6, seed=2).lamp(-9.2, 1, 3.4, arm=0)
    s.pic("observatory", dome_, 28, 0, 5)
    def scope(a):
        a.dome(4.35, "#dfe5f2", 0, 0, 0, .94, 34); [a.line([(math.sin(g) * 4.37 * math.cos(e), 4.1 * math.sin(e), math.cos(g) * 4.37 * math.cos(e)) for e in np.linspace(0, 1.45, 9)], .07, "#b9c3da") for g in (-1.25, -.8, .9, 1.3)]; a.cyl(4.45, .3, "#b9c3da", 0, -.1, 0, n=34)
        a.line([(math.sin(g) * 4.3 * math.cos(e), 4.04 * math.sin(e), math.cos(g) * 4.3 * math.cos(e)) for g in (.2,) for e in np.linspace(.1, 1.5, 12)], .85, "#4a4660", n=10); a.pole((.5, 2.4, 2), (1.9, 6.6, 4.6), .72, "#ffc928", n=20).pole((1.7, 6, 4.2), (2.06, 7.1, 4.9), .84, "#ff7a5c", n=20).pole((2.02, 6.98, 4.8), (2.1, 7.24, 5), .66, "#9fd8ff", n=18, lit=True)
    s.pic("scope", scope, 28, 0, 5)
    def meteor(r, seed):
        def fn(a):                                                                 # one that has landed, still hot
            R = r * 2.3; a.ring(R, R * .2, "#e6b878", 0, 0, 0, flat=True, n=30).ball(R * .97, "#b98650", 0, -.05, 0, sy=.08).ball(R * .62, "#ff8a3c", 0, .06, .1, sy=.09, lit=True, glow="#ff9d4a"); a.rock(r, "#6b5560", 0, r * .1, 0, 1, .95, 1, seed, .14, 2)
            q = np.random.default_rng(seed)
            for i in range(6): g, e = q.uniform(-1.1, 1.1), q.uniform(-.1, 1); a.ball(r * q.uniform(.14, .27), "#4a3a46", math.sin(g) * math.cos(e) * r * .93, r * .66 + math.sin(e) * r * .84, math.cos(g) * math.cos(e) * r * .93, sz=.5, n=10)
            for i in range(3): g = -.8 + i * .8; a.line([(math.sin(g) * r * 1.0, r * .3, math.cos(g) * r * 1.0), (math.sin(g + .3) * r * .98, r * .7, math.cos(g + .3) * r * .96), (math.sin(g + .2) * r * .8, r * 1.2, math.cos(g + .2) * r * .8)], .06 * r, "#ffb03a", lit=True, glow="#ffcf6a")
            [a.rock(r * .2, "#6b5560", math.cos(g) * R * 1.12, 0, math.sin(g) * R * 1.1, seed=i) for i, g in enumerate((.4, 1.3, 2.5, 3.6))]
        return fn
    s.pic("meteor1", meteor(1.7, 3), 31, 0, 12).pic("meteor2", meteor(1, 8), 33, 0, 12)
    def oasis(a):
        a.ball(5.4, "#e9cf8e", 0, -.1, 0, sy=.05).ball(5, "#8fc86a", 0, -.08, 0, sy=.05).ball(4.3, "#5fc0d8", 0, 0, 0, sy=.05).ball(3, "#7fd3e6", -.4, .06, .4, sy=.05); a.palm(-4, -1, 8.4, -.18).palm(-2.6, -1.8, 10, .12).palm(4.2, -1, 7.6, .28); [a.grass(x, z, .9, "#6fb85a") for x, z in ((-4.6, 1), (4.8, .8), (-3.4, 2.4), (3.4, 2.4), (.4, 3.2))]; [a.cyl(.05, 1.7, "#5a9a50", 2.6 + i * .24, .1, -1 + i * .2, n=5).cyl(.11, .5, "#8a5a36", 2.6 + i * .24, 1.3 + .2 * (i % 2), -1 + i * .2, n=7) for i in range(4)]; a.rock(.6, "#d9a878", -5, 0, 1.6, seed=4).rock(.4, "#e0b288", 5.4, 0, 1.6, seed=6).flower(-1.6, 3.2, .6, "#ff8fc0").flower(1.8, 3, .6, "#ffffff")
    s.pic("oasis", oasis, 28, 0, 9)
    def camel(a):
        C, D = "#e0a866", "#c98a4a"; a.ball(1.1, C, 0, 2.2, 0, sx=1.35, sy=.8, sz=.7).ball(.62, C, -.35, 3, 0, sy=1.05, sz=.8); [a.line([(x, 1.9, z), (x + .06, 1.1, z), (x, .1, z)], .17, C).cyl(.2, .16, D, x + .05, 0, z, n=10) for x, z in ((-.95, .3), (.9, .32), (-.75, -.3), (1.08, -.3))]
        a.line([(1.1, 2.1, 0), (1.7, 2.1, 0), (2.1, 2.8, 0), (2.15, 3.7, 0)], .3, C, n=10).ball(.4, C, 2.4, 3.9, 0, sx=1.5, sy=.85, n=12).ball(.2, D, 2.86, 3.78, 0, n=9).ball(.07, INK, 2.5, 4.05, .3, n=6).ball(.14, D, 2.1, 4.24, .16, sy=1.4, n=8); a.box(1.4, .7, 1.7, "#ff5d6c", .1, 2.5, 0, r=.2).box(1.44, .16, 1.74, "#ffd23d", .1, 2.65, 0).box(1.2, .5, 1.5, "#4a9dff", .1, 3.05, 0, r=.2); [a.ball(.1, "#ffd23d", -.5 + i * .3, 2.4, .9, n=7) for i in range(5)]; a.line([(-1.4, 2.4, 0), (-1.75, 1.9, 0), (-1.7, 1.3, 0)], .07, C).ball(.13, D, -1.7, 1.2, 0, n=8).line([(2.7, 3.7, .2), (1.6, 2.6, .4), (.8, 3.1, .5)], .04, "#8a5a36")
    s.pic("camel", camel, 33)
    def tent(a):
        a.gable(6, 3, 5, "#c94f4a", 0, 1.6, 0, trim="#ffd23d", over=.16, thick=.12).box(5.6, 1.7, 4.6, "#ffeccb", 0, 0, 0); [a.box(.5, 1.7, 4.64, "#e06a5a", -2.5 + i * 1, 0, 0) for i in range(6)]; a.poly([(-1.3, 0), (1.3, 0), (0, 3.1)], .1, "#6a3a46", 0, 0, 2.36).poly([(-1.4, 0), (-.6, 0), (0, 3.2)], .2, "#ffd23d", 0, 0, 2.4).poly([(1.4, 0), (0, 3.2), (.6, 0)], .2, "#ffd23d", 0, 0, 2.4)
        a.box(3.4, .1, 2, "#8a5ac0", 0, 0, 3.6); [a.box(.3, .12, 2, "#ffd23d", -1.2 + i * .8, 0, 3.6) for i in range(4)]; [a.ball(.42, c, x, .36, 3, sy=.6, sx=1.2) for x, c in ((2.4, "#4a9dff"), (3.2, "#ff9d2e"))]; [a.pole((q * 3.2, 1.7, 2.3), (q * 4.6, 0, 3), .04, "#8a5a36") for q in (-1, 1)]; [a.turned([(0, 0), (.26, 0), (.44, .5), (.3, .9), (.2, 1), (.26, 1.1), (0, 1.1)], c, x, 0, 2.9) for x, c in ((-3.2, "#d97b4c"), (-2.5, "#e08a5a"))]
    s.pic("tent", tent, 30, -10)
    def jeep(a): a.box(4.4, 1, 2, "#6fae7a", 0, .7, 0, r=.16).box(1.6, .7, 1.96, "#5f9a6a", 1.6, 1.4, 0, r=.12).pole((.7, 1.7, .9), (.4, 2.8, .9), .07, "#4a4660").pole((.4, 2.8, .9), (-1.9, 2.8, .9), .07, "#4a4660").pole((-1.9, 2.8, .9), (-2.1, 1.7, .9), .07, "#4a4660").box(2.6, .1, 1.9, "#ffeccb", -.8, 2.8, 0).box(.8, .7, 1.6, "#a0713e", -.4, 1.6, 0, r=.1).box(1, .8, .8, "#d9a066", -1.6, 1.6, .2).box(.8, .5, .7, "#ff5d6c", -1.6, 2.4, .1).cyl(.5, .3, "#33304a", -2.4, 1.3, 0, rz=90).ball(.18, "#fff3b0", 2.4, 1.3, .7, lit=True).box(.2, .3, 1.9, "#4a4660", 2.3, .6, 0); [a.wheel(.62, "#33304a", x, .62, .9, .36, "#e8d3a0") for x in (-1.4, 1.5)]
    s.pic("jeep", jeep, 32)
    s.pic("cactus1", lambda a: (a.cactus(0, 0, 6), a.rock(.5, "#d9a878", 1.2, 0, .6, seed=1), a.grass(-1, .5, .6, "#b9b45a")), 30).pic("cactus2", lambda a: (a.cactus(0, 0, 3.6, "#5cb878", flower="#ffd23d"), [a.ball(.5, "#5cb878", 1.2 + i * .5, .4 + .1 * (i % 2), .3, sy=.9, n=12) for i in range(3)], [a.ball(.14, "#ff8fc0", 1.2 + i * .5, .9 + .1 * (i % 2), .4, n=7) for i in range(3)]), 32)
    s.pic("rocks", lambda a: ([a.rock(r, c, x, y, z, seed=i) for i, (x, y, z, r, c) in enumerate(((0, 0, 0, 1.5, "#e0a878"), (-1.8, 0, .4, .9, "#d99a68"), (1.7, 0, .3, 1, "#e9b688"), (.2, 1.3, 0, .9, "#eabf94"), (.6, 0, 1.3, .4, "#d99a68")))], a.grass(-1, 1.2, .6, "#b9b45a"), a.grass(2.4, .9, .5, "#c9c06a")), 32)
    s.pic("ruin", lambda a: ([a.box(1.3, .7, 1.2, a.pick(["#f0d5a0", "#e6c88e", "#f7e0b0"]), -3.2 + i * 1.32 + .4 * (j % 2), j * .7, 0, r=.05) for j in range(4) for i in range(6 - j * 1) if (i + j) % 7 != 5], a.poly([(-.9, 0), (.9, 0), (.6, 6), (0, 6.8), (-.6, 6)], 1.4, "#f0d5a0", 4.4, 0, 0), [a.box(.7, .5, .1, "#c99a5c", 4.4, .8 + i * .9, .74) for i in range(6)], a.rock(.6, "#e0a878", 6, 0, .6, seed=3)), 30, -10)
    s.pic("skull", lambda a: (a.ball(.6, "#fff6e4", 0, .7, 0, sx=.9, sy=1.1), a.ball(.42, "#fff6e4", 0, .3, .3, sy=.9), [a.ball(.16, "#6a4a4a", q * .24, .74, .5, n=8).line([(q * .4, 1.1, 0), (q * 1.1, 1.3, 0), (q * 1.4, 1.9, 0)], .1, "#fff6e4") for q in (-1, 1)], [a.line([(1.8 + i * .4, 0, -.2), (1.7 + i * .4, .8 - i * .08, .1), (2 + i * .4, 1 - i * .1, .5)], .07, "#fff6e4") for i in range(5)], a.grass(-1.2, .3, .5, "#b9b45a")), 34)


def canyon(s):
    def far(a):
        q = np.random.default_rng(17); L0 = [mix(c, "#f0c8d0", .4) for c in ("#f0a468", "#ea9358", "#d97b45", "#f4b37a", "#cf6f3d")]
        for i, x in enumerate(np.linspace(-150, 150, 10)): butte(a, x + q.uniform(-6, 6), -2, -80, q.uniform(34, 54), q.uniform(24, 44), i + 20, ("mesa", "butte", "mesa", "spire")[i % 4], L0, "#e9b49a")
        for x, w, h, k in ((-126, 40, 42, "butte"), (-92, 24, 40, "spire"), (-60, 58, 36, "mesa"), (-14, 16, 24, "spire"), (44, 38, 44, "butte"), (70, 22, 34, "spire"), (112, 60, 40, "mesa")): butte(a, x, -2, -36, w, h, int(x) % 17, k)
        f = lambda x: 6 + 3.6 * math.sin(x / 24 + 2) + 1.4 * math.sin(x / 8); slope(a, f, -154, 154, -8, -2, ["#efae76", "#e6a069", "#f6bb86"], seed=4)
        for i in range(44): x = -150 + i * 7 + q.uniform(-2, 2); (a.bush(x, -7, q.uniform(.9, 1.6), a.pick(["#9ab06a", "#86a060"]), y=f(x) - .8) if i % 3 else a.pine(x, -7, q.uniform(3.6, 5.4), "#6f9a68", y=f(x) - .8))
        f2 = lambda x: 3 + 2 * math.sin(x / 16 + 4) + 1 * math.sin(x / 6); slope(a, f2, -154, 154, 3, -2, ["#f6bf8a", "#eeb27c", "#fccb98"], seed=6)
        for i in range(24): x = -148 + i * 12.7 + q.uniform(-3, 3); (butte(a, x, f2(x) - 2, 4, q.uniform(5, 8), q.uniform(5, 9), i, "butte") if i % 4 == 0 else a.cactus(x, 4, q.uniform(2.4, 4.4), "#6aae78", y=f2(x) - .6) if i % 2 else a.rock(q.uniform(1, 1.7), "#d98a5a", x, f2(x) - .7, 4, seed=i))
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    def span(a):                                                                   # one bay of the trestle bridge (7 m); its top is at y 11.5
        W1, W2 = "#a86a3a", "#c48d55"; a.box(7.06, .6, 2.6, W1, 0, 10.9, 0); [a.box(.46, .24, 3, W2, -3.2 + i * .92, 11.46, 0) for i in range(8)]; [a.box(7.06, .16, .16, "#d9d3dc", 0, 11.7, z) for z in (-.9, .9)]; [a.box(7.06, .16, .12, W2, 0, y, 1.5) for y in (12.4, 12.9)]; [a.box(.16, 1.5, .16, W1, x, 11.5, 1.5) for x in (-3.4, 0, 3.4)]
        for z, k in ((-1, .8), (1.2, 1)): [a.pole((q * 1.7, 0, z), (q * .8, 11, z), .26, shade(W2, k)) for q in (-1, 1)]; [a.box(3.6 - y * .15, .3, .24, shade(W1, k), 0, y, z + .2) for y in (1.4, 4.6, 7.8, 10.4)]; [a.pole((-1.6 + y * .08, y, z + .2), (1.3 - y * .06, y + 3, z + .2), .12, shade(W2, k)).pole((1.6 - y * .08, y, z + .2), (-1.3 + y * .06, y + 3, z + .2), .12, shade(W2, k)) for y in (1.5, 4.7, 7.9)]
        [a.pole((q * 1.2, 7.6, 1), (q * 3.5, 10.8, 1), .16, W2) for q in (-1, 1)]; a.box(4.6, .8, 3.6, "#cfa58a", 0, -.4, 0)
    s.pic("span", span, 25, 0, 0, crop=(-3.5, 3.5))
    def engine(a):
        G_, R, Y, K = "#3f8f6a", "#ff5d6c", "#ffc928", "#4a4660"; a.box(6.4, .5, 2, K, 0, .9, 0).cyl(1.05, 4, G_, .9, 2.2, 0, rz=90, n=24); [a.cyl(1.09, .16, Y, x, 2.2, 0, rz=90, n=24) for x in (-.6, .9, 2.4)]; a.cyl(1.1, .3, K, 2.95, 2.2, 0, rz=90, n=24).cyl(.5, .2, Y, 3.1, 2.2, 0, rz=90, n=16); a.box(2.2, 2.8, 2.3, R, -2.2, 1.2, 0, r=.08).box(2.8, .26, 2.8, Y, -2.2, 4, 0, r=.08).box(1.2, 1, .1, "#cfeaff", -2.2, 2.6, 1.16, lit=True).box(2.24, .2, 2.34, Y, -2.2, 2.1, 0)
        a.turned([(.3, 0), (.34, .7), (.66, 1.3), (.6, 1.5), (0, 1.5)], K, 2.2, 3.1, 0).turned([(0, 0), (.42, 0), (.42, .5), (0, .8)], Y, .9, 3.1, 0).cyl(.13, .5, Y, -.3, 3.2, 0).ball(.18, Y, -.3, 3.8, 0); a.cyl(.34, .4, Y, 3.1, 3.5, 0, rz=90).cyl(.28, .44, "#fff3b0", 3.12, 3.5, 0, rz=90, lit=True); a.poly([(0, 0), (1.3, 0), (0, 1)], 1.9, R, 3.1, .1, 0)
        [a.wheel(r, R, x, r, 1, .24, Y) for x, r in ((-2.4, .82), (-.6, .82), (1.1, .5), (2.4, .5))]; a.box(2.2, .16, .16, "#e8ebf3", -1.5, .76, 1.24).line([(-1, 3, .9), (2.6, 3, .9)], .06, Y)
    s.pic("engine", engine, 28, 0, 3)
    def wagon(c, kind):
        def fn(a):
            K = "#4a4660"; a.box(5, .3, 2, K, 0, .8, 0); [a.wheel(.48, K, x, .48, .95, .22, "#ffc928") for x in (-1.6, 1.6)]; a.box(.6, .2, .3, K, -2.7, .9, 0).box(.6, .2, .3, K, 2.7, .9, 0)
            if kind == 2: a.box(4.8, 2.5, 2.2, c, 0, 1.1, 0, r=.06).poly([(-2.7, 0), (2.7, 0), (2.3, .6), (-2.3, .6)], 2.6, shade(c, .7), 0, 3.6, 0); [a.box(.8, 1, .1, "#cfeaff", -1.7 + i * 1.14, 2.1, 1.12, lit=True).box(1, .1, .2, "#fffaf0", -1.7 + i * 1.14, 1.95, 1.14) for i in range(4)]; a.box(4.84, .2, 2.24, "#fffaf0", 0, 1.4, 0); return
            a.box(4.8, 1.3, 2.1, c, 0, 1.1, 0); [a.box(.14, 1.34, 2.14, shade(c, .8), -2.3 + i * .92, 1.1, 0) for i in range(6)]
            if kind == 0: [a.rock(.5, a.pick(["#f0a468", "#ffd23d", "#cf6f3d", "#ffe07a"]), -1.9 + (i % 7) * .62, 2.1 + .3 * (i // 7), a.rnd(-.4, .4), seed=i) for i in range(12)]
            elif kind == 1: [a.cyl(.42, 4.4, "#c48d55", 0, 2.7 + .7 * (i // 3), -.6 + (i % 3) * .6 + .3 * (i // 3), rz=90, n=12) for i in range(5)]; [a.cyl(.34, 4.44, "#f0d0a0", 0, 2.7 + .7 * (i // 3), -.6 + (i % 3) * .6 + .3 * (i // 3), rz=90, n=12) for i in range(5)]
            else: a.crate(-1.3, 2.4, 0, 1.4).crate(.3, 2.4, 0, 1.2, "#c48d55").barrel(1.6, 2.4, 0, .5, 1.2)
        return fn
    for i, (c, k) in enumerate((("#4a9dff", 0), ("#ffc928", 1), ("#3fb87f", 3), ("#ff7a5c", 2))): s.pic(f"wagon{i + 1}", wagon(c, k), 28, 0, 3)
    def arch(a):                                                                   # a natural arch
        L = ("#f0a468", "#ea9358", "#d97b45", "#f4b37a", "#cf6f3d")
        for q, w in ((-1, 5), (1, 6)): [a.rock(w * (.52 - .02 * j), L[(j + (q > 0)) % 5], q * 5.4 + .2 * (-1) ** j, j * 1.55, 0, 1, .62, .9, j + 7 * q + 20, .1) for j in range(6)]
        for i, g in enumerate(np.linspace(.25, math.pi - .25, 11)): a.rock(1.8, L[i % 5], math.cos(g) * 5.4, 8 + math.sin(g) * 2.7, 0, 1.1, .8, 1, i + 60, .1)
        a.bush(-8, 1.6, .9, "#9ab06a").cactus(8.4, 1.2, 2.6).rock(.8, "#d97b45", 3, 0, 2, seed=5).rock(.5, "#ea9358", 1.8, 0, 2.2, seed=8).grass(-2.6, 1.8, .7, "#c9b25a")
    s.pic("arch", arch, 27, 0, 5)
    def hoodoo(a):                                                                 # balanced rocks
        L = ("#f0a468", "#ea9358", "#d97b45", "#f4b37a", "#cf6f3d")
        for x, z, h, r in ((-2.4, 0, 7, 1.1), (.4, .5, 5, .9), (2.8, 0, 6, 1)): [a.rock(r * (1.25 - .3 * math.sin(j / (h / .95) * math.pi)), L[(j + int(x * 3)) % 5], x + .1 * (-1) ** j, j * .95, z, 1, .8, 1, j + int(x * 10) + 50, .08) for j in range(int(h / .95))]; a.rock(r * 1.7, L[3], x + .1, h * .96, z, 1.2, .6, 1, int(h) + 3, .1)
        a.grass(-1, 1.2, .7, "#c9b25a").bush(4.4, .8, .7, "#9ab06a").rock(.5, L[2], 1.6, 0, 1.5, seed=2)
    s.pic("hoodoo", hoodoo, 30)
    s.pic("butte", lambda a: (butte(a, 0, -.6, 0, 15, 13, 5, "butte", d=.55), a.bush(-6, 3.4, .8, "#9ab06a"), a.rock(1, "#d97b45", 5.6, 0, 3.4, seed=2)), 26, 0, 3)
    def station(a):
        a.box(9, .8, 5, "#c48d55"); [a.box(.08, .82, 5.02, "#8a5a36", -4.4 + i * .8, 0, 0) for i in range(12)]; a.box(6.6, 3, 3.4, "#ffd98a", 0, .8, -.4); [a.box(6.64, .08, 3.44, "#e6b85a", 0, 1.1 + i * .5, -.4) for i in range(6)]; a.saddle(8.4, 2, 5.2, "#c9574a", 0, 3.8, 0, rows=4, over=.06); [a.cyl(.12, 3, "#fffaf0", x, .8, 2.2, n=8) for x in (-4, -1.4, 1.4, 4)]; a.door(0, .8, 1.34, 1.3, 2.2, "#4a9d8a", "#fffaf0"); [a.window(x, 1.7, 1.34, 1.2, 1.2, "#fffaf0", shutters="#4a9d8a") for x in (-2.2, 2.2)]; a.cyl(.7, .16, "#fffaf0", 0, 4.9, 2.7, rx=90, n=20).pole((0, 4.9, 2.86), (.3, 5.1, 2.86), .05, INK).pole((0, 4.9, 2.86), (0, 5.34, 2.86), .05, INK); a.chimney(2.6, 4.8, -.8, 1.9); a.crate(-3.6, .8, 1.6, .9).barrel(3.4, .8, 1.7, .4, 1).sack(2.6, .8, 1.9, .34); [a.box(1.6, .2, .5, "#d9a066", -5, .1 + i * .24, .6 - i * .4) for i in range(3)]
    s.pic("station", station, 30, -14, 4)
    def tank(a): [a.pole((q * 1.7, 0, z), (q * 1.2, 4.6, z * .7), .18, "#8a5a36") for q in (-1, 1) for z in (-1.4, 1.4)]; [a.box(3.2 - y * .1, .18, .18, "#a0713e", 0, y, 1.3 - y * .06) for y in (1.4, 3.2)]; a.box(4, .3, 3.6, "#a0713e", 0, 4.6, 0).cyl(1.8, 3, "#c98a5a", 0, 4.9, 0, n=20); [a.cyl(1.83, .12, "#4a4660", 0, y, 0, n=20) for y in (5.4, 6.4, 7.4)]; a.cone(2.1, 1.4, "#8d5c3d", 0, 7.9, 0, 20).line([(1.6, 5.2, .8), (2.8, 5, 1), (3, 4, 1)], .14, "#4a4660").ladder if False else a; a.grass(-1.8, 1.6, .7, "#c9b25a")
    s.pic("tank", tank, 30)
    def mine(a):                                                                   # a way into the rock, and an ore cart
        L = ("#ea9358", "#d97b45", "#f0a468"); [a.rock(r, L[i % 3], x, y, -1, 1.1, .8, 1, i + 5, .12) for i, (x, y, r) in enumerate(((-3.4, 0, 2.6), (3.4, 0, 2.7), (-2.6, 2.4, 2.2), (2.6, 2.6, 2.2), (0, 3.6, 2.8), (-4.8, 0, 1.6), (5, 0, 1.7)))]; a.box(3, 3.6, .3, "#4a3440", 0, 0, .9).box(.5, 3.8, .6, "#a0713e", -1.7, 0, 1.2).box(.5, 3.8, .6, "#a0713e", 1.7, 0, 1.2).box(4.4, .6, .7, "#b9803e", 0, 3.7, 1.2); a.lamp(-2.8, 1.8, 3, arm=0); [a.box(.14, .1, 4, "#8a93ad", .5 * q, .06, 3) for q in (-1, 1)]; [a.box(1.7, .08, .3, "#a0713e", 0, 0, 1.6 + i * .7) for i in range(5)]
        a.poly([(-.9, 0), (.9, 0), (1.2, 1), (-1.2, 1)], 1.5, "#8a93ad", 0, .5, 2.8); [a.wheel(.26, "#4a4660", q * .6, .3, 3.6, .14) for q in (-1, 1)]; [a.rock(.34, a.pick(["#ffd23d", "#ffe07a", "#f0a468"]), -.7 + i * .34, 1.4, 2.8 + .3 * (i % 2), seed=i) for i in range(6)]
    s.pic("mine", mine, 30, 0, 6)
    def pump(a):                                                                   # a windpump
        [a.pole((q * 1.3, 0, z), (q * .3, 8, z * .2), .1, "#8a93ad") for q in (-1, 1) for z in (-1, 1)]; [a.pole((-1.3 + y * .125, y, .9), (1.1 - y * .12, y + 2, .7), .05, "#8a93ad").pole((1.3 - y * .125, y, .9), (-1.1 + y * .12, y + 2, .7), .05, "#8a93ad") for y in (0, 2, 4, 6)]; a.cyl(1.4, .8, "#8a93ad", 3, 0, .4, n=18).cyl(1.2, .06, "#5fc0d8", 3, .8, .4, n=18).pole((0, 8.3, 0), (2.4, 8.5, -.2), .08, "#8a93ad").poly([(0, -.5), (1.2, -.8), (1.2, .8), (0, .5)], .08, "#ff5d6c", 2.2, 8.5, -.2)
    s.pic("pump", pump, 29)
    s.pic("vanes", lambda a: ([a.push() and a.poly([(-.2, .5), (.2, .5), (.42, 1.9), (-.3, 1.9)], .08, "#e8ebf3" if i % 2 else "#ffc27a").pop(0, 0, 0, tilt=i * 30) for i in range(12)], a.ring(1.2, .05, "#8a93ad", 0, 0, .1), a.ball(.3, "#ff5d6c", 0, 0, .1)), 29, 0, 0)
    s.pic("cart", lambda a: (a.box(4.6, .3, 2, "#a0713e", 0, 1.2, 0), a.box(4.6, .8, .16, "#c48d55", 0, 1.4, 1), [mesh(a, [(math.cos(g) * 0 + x0, 1.6 + 2 * math.sin(t), 1.1 * math.cos(t)) for x0 in (-2.4 + i * .8, -1.62 + i * .8) for t in np.linspace(0, math.pi, 9) for g in (0,)], [f for j in range(8) for f in ((j, 9 + j, j + 1), (j + 1, 9 + j, 10 + j), (j, j + 1, 9 + j), (j + 1, 10 + j, 9 + j))], "#fff6e4" if i % 2 else "#f3e2c4", 60) for i in range(6)], [a.ring(1, .12, "#8a5a36", x, 1, 1.2) and [a.pole((x, 1, 1.2), (x + math.cos(g) * 1, 1 + math.sin(g) * 1, 1.2), .05, "#c48d55") for g in np.linspace(0, math.tau, 9)[:-1]] for x in (-1.6, 1.6)], a.barrel(3.4, 0, .5, .45, 1.1), a.pole((2.3, 1.2, 0), (4.6, .2, .4), .08, "#a0713e")), 31)
    s.pic("cactus1", lambda a: (a.cactus(0, 0, 5.4), a.rock(.5, "#d97b45", 1.1, 0, .6, seed=1), a.grass(-1, .5, .6, "#c9b25a")), 30).pic("cactus2", lambda a: (a.cactus(0, 0, 3.2, "#5cb878", flower="#ffd23d"), a.rock(.7, "#ea9358", 1.4, 0, .3, seed=4), a.rock(.4, "#d97b45", 2, 0, .8, seed=2)), 32)
    s.pic("rail", lambda a: ([a.pole((-4 + i * 2.7, 0, 0), (-4 + i * 2.7 + .1 * (-1) ** i, 1.6, 0), .16, "#a0713e") for i in range(4)], [a.pole((-4.4, y, .16), (4.6, y + .06, .16), .1, "#c48d55") for y in (.6, 1.2)], a.rock(.4, "#d97b45", -2.4, 0, .4, seed=1), a.grass(1, .4, .7, "#c9b25a"), a.grass(-3.4, .4, .5, "#c9b25a")), 30)


def camp(s):
    PINE = ("#3f8f72", "#4a9d7c", "#378068")
    def far(a):
        q = np.random.default_rng(18)
        for i, x in enumerate(np.linspace(-150, 150, 10)): peak(a, x + q.uniform(-8, 8), -60, q.uniform(28, 42), q.uniform(28, 50), "#8fa3d6", "#ffffff", .6, i + 500, rough=.34)
        f = lambda x: 11 + 5 * math.sin(x / 25 + 3) + 2.4 * math.sin(x / 9); slope(a, f, -154, 154, -14, -2, ["#7fbf9c", "#74b391", "#8acaa6"], seed=4); wood(a, f, -152, 152, -13, 190, 7, 13, "pine", [mix(c, "#9fc4d0", .25) for c in PINE], down=1.4)
        for x in (-62, 92): y = f(x) - 1; [a.pole((x + e * 2, y, -10), (x + e * 1.2, y + 12, -10), .22, "#a0713e") for e in (-1, 1)]; [a.pole((x - 1.9 + k * .1, y + k * 2.6, -9.8), (x + 1.8 - k * .1, y + k * 2.6 + 2.6, -9.8), .1, "#c48d55") for k in range(4)]; a.box(5, 2.8, 4, "#c48d55", x, y + 12, -10).box(3.6, 1, .1, "#ffe29a", x, y + 13.2, -7.94, lit=True).gable(5.6, 1.8, 4.6, "#8a4a36", x, y + 14.8, -10)     # fire lookouts
        a.ball(1, "#7cc0e6", -8, 1.4, -4, sx=42, sy=.9, sz=2) if False else None
        f2 = lambda x: 4.6 + 2.6 * math.sin(x / 17 + 1) + 1.3 * math.sin(x / 6); slope(a, f2, -154, 154, 2, -2, ["#8fd08e", "#84c484", "#9bdb99"], seed=6); wood(a, f2, -152, 152, 3, 110, 5, 9, "pine pine round", PINE)
        for i in range(11): x = -142 + i * 28 + q.uniform(-4, 4); (cottage(a, x, f2(x) - 2.6, 8, 4, 2.4, "#b57d46", "#8a4a36", 1) if i % 2 else tent_(a, x, 8, 4.4, 3, 3, a.pick(["#ff8f6b", "#ffc928", "#4a9dff"])) if f2(x) < 0 else cottage(a, x, f2(x) - 2.6, 8, 4, 2.4, "#c98a5a", "#5a8f68", 1))
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    for i, (c, t) in enumerate((("#ff8f6b", "#fff3dc"), ("#4a9dff", "#ffe07a"), ("#ffc928", "#fff3dc"))): s.pic(f"tent{i + 1}", lambda a, c=c, t=t, i=i: (tent_(a, 0, 0, 5.6, 3.9, 5, c, t), a.poly([(-2.6, 0), (2.6, 0), (0, 3.6)], .06, shade(c, 1.2), 0, 0, 2.52) if False else a, a.box(.5, 1, .5, "#ff5d6c", 3.4, 0, 3, r=.1) if i == 0 else a.crate(-3.4, 0, 2.8, .8), a.cyl(.3, 1.4, "#8fd0ff", -3.6, .3, 3, rz=90, n=12) if i == 0 else a.box(1, 1.2, .6, "#3fb87f", 3.4, 0, 2.8, r=.16), a.grass(-2.2, 3, .6), a.grass(2.2, 3.2, .5)), 30, -14)
    def dome(a):
        a.dome(2.8, "#3fd07f", 0, 0, 0, .92, 26); [a.line([(math.sin(g) * 2.82 * math.cos(e), 2.6 * math.sin(e), math.cos(g) * 2.82 * math.cos(e)) for e in np.linspace(0, math.pi, 17)], .08, "#fff3dc") for g in (-.9, .9)]; a.poly([(1.1 * math.cos(g), 1.9 * math.sin(g)) for g in np.linspace(0, math.pi, 13)], .2, "#ffd98a", 0, 0, 2.7, lit=True, glow="#ffcf6a").poly([(-1.2, 0), (-.7, 0), (-.3, 1.86), (-.9, 1.4)], .3, "#2fa865", 0, 0, 2.74).poly([(1.2, 0), (.9, 1.4), (.3, 1.86), (.7, 0)], .3, "#2fa865", 0, 0, 2.74); a.box(1.8, .06, 1, "#ff8f6b", 0, 0, 3.5); [a.box(.5, .3, .8, "#8a5a36", 2 + i * .56, 0, 3, r=.1) for i in range(2)]
    s.pic("dome", dome, 31)
    def van(a):
        a.box(6.2, 1.5, 2.4, "#4ac0c0", 0, .7, 0, r=.35).box(6, 1.4, 2.3, "#fffaf0", -.1, 1.9, 0, r=.4).box(6.24, .16, 2.44, "#ffc928", 0, 1.86, 0); [a.box(1.1, .8, .1, "#ffe29a" if i < 3 else "#cfeaff", -2.2 + i * 1.4, 2.2, 1.14, lit=True, r=.1) for i in range(4)]; a.box(4, .5, 2, "#ff8f6b", -.6, 3.3, 0, r=.1); [a.wheel(.56, "#33304a", x, .56, 1.06, .3) for x in (-1.9, 1.9)]; a.ball(.22, "#fff3b0", 3.06, 1.3, .7, lit=True).box(1.3, 2, .1, "#3fa8a8", -.7, .8, 1.24)
        a.awning(4, 2.2, "#ff5d6c", "#fffaf0", -1, 3.1, 1.2, 8, drop=.2); [a.cyl(.05, 2.8, "#8a93ad", x, 0, 3.3, n=6) for x in (-2.9, .9)]; a.box(1.6, .1, .9, "#c48d55", -1, 1, 2.6); [a.box(.1, 1, .1, "#8a5a36", -1 + q * .6, 0, 2.6) for q in (-1, 1)]; a.cyl(.16, .3, "#ff8f6b", -1.2, 1.1, 2.6, n=9).cyl(.2, .36, "#ffd98a", -.6, 1.1, 2.6, n=9, lit=True); [a.box(.6, .1, .6, c, x, .6, 2.8).box(.6, .7, .1, c, x, .7, 2.5) for x, c in ((-2.4, "#ffc928"), (.4, "#4a9dff"))]
    s.pic("van", van, 31)
    def cabin(a):
        for i in range(9): c = a.pick(["#a56d3a", "#94602f", "#b57d46"]); a.cyl(.25, 7.4, c, 0, .3 + i * .46, 2.4, rz=90, n=10); [a.cyl(.18, .06, "#e9c998", q * 3.72, .3 + i * .46, 2.4, rz=90, n=10) for q in (-1, 1)]
        a.box(6.8, 4.1, 4.4, "#8a5a30").gable(8, 2.8, 6.4, "#4f8f68", 0, 4.1, .4, trim="#fff3dc", over=.1).door(-1.7, 0, 2.7, 1.3, 2.4, "#c94f4a", "#fff3dc").window(1.4, 1.5, 2.7, 1.8, 1.4, "#fff3dc", box="#ff8f6b").window(0, 4.7, 2.8, 1, .9, "#fff3dc").chimney(2.4, 4.8, -.6, 2.4, 1, "#b9b3c4"); a.box(8, .3, 2.4, "#c48d55", 0, 0, 3.8); [a.cyl(.13, 3.8, "#8a5a36", x, .3, 4.8, n=8) for x in (-3.7, 3.7)]; [a.box(3.4, .12, .12, "#8a5a36", 2, .3 + y, 4.8) for y in (.5, 1)]; a.ball(.3, "#ffe29a", -2.8, 2.7, 3, lit=True); [a.cyl(.22, 1.2, "#c48d55", 4.6 + (i % 3) * .46, .24 + (i // 3) * .42, 2.8, rx=90, n=9).cyl(.17, 1.24, "#f0d0a0", 4.6 + (i % 3) * .46, .24 + (i // 3) * .42, 2.8, rx=90, n=9) for i in range(6)]
    s.pic("cabin", cabin, 29, -16)
    def table(a): a.box(3.6, .16, 1.3, "#c48d55", 0, 1.3, 0); [a.box(3.6, .14, .6, "#b57d46", 0, .7, z) for z in (-1.2, 1.2)]; [a.pole((q * 1.2, 0, 1.2), (q * 1.2, 1.3, .2), .1, "#8a5a36") for q in (-1, 1)]; a.box(1.2, .1, .9, "#ff5d6c", -.6, 1.46, 0).cyl(.24, .5, "#ffd98a", .9, 1.46, 0, n=10, lit=True).cyl(.28, .1, "#4a4660", .9, 1.96, 0, n=10).ring(.18, .04, "#4a4660", .9, 2.2, 0).cyl(.14, .26, "#4a9dff", .2, 1.46, .2, n=9).ball(.24, "#d99a56", -.7, 1.7, .1, sx=1.5, n=10)
    s.pic("table", table, 33, 0, 8)
    def canoe(a): a.poly([(-3.2, 1.2), (-2.8, .3), (-1.6, 0), (1.6, 0), (2.8, .3), (3.2, 1.2), (2.6, .9), (-2.6, .9)], 1.2, "#ff5d6c", 0, .4, 0).poly([(-3.1, 1.14), (-2.9, .7), (2.9, .7), (3.1, 1.14), (2.6, .92), (-2.6, .92)], 1.26, "#fff3dc", 0, .4, 0); [a.pole((x - .3, 0, .4), (x + .3, .9, -.3), .1, "#8a5a36").pole((x + .3, 0, .4), (x - .3, .9, -.3), .1, "#8a5a36") for x in (-1.7, 1.7)]; a.pole((-2.4, .2, 1), (2, 1.6, .8), .07, "#c48d55").poly([(-.2, 0), (.2, 0), (.24, 1), (-.24, 1)], .1, "#c48d55", 2.4, 1.3, .8, rz=-72)
    s.pic("canoe", canoe, 32)
    def hammock(a):
        for x in (-3.6, 3.6): a.pine(x, -.2, 8, PINE[0])
        pts = lambda k: [(-3 + 6 * u, 2.4 - 1.3 * math.sin(u * math.pi) + .16 * k, .5 * k * math.sin(u * math.pi) + .5) for u in np.linspace(.14, .86, 9)]
        for k, c in ((-1, "#ff8f6b"), (-.5, "#fff3dc"), (0, "#ffc928"), (.5, "#fff3dc"), (1, "#ff8f6b")): a.line(pts(k), .17, c)
        a.line([(-3.4, 2.7, 0), pts(0)[0]], .05, "#fff3dc").line([(3.4, 2.7, 0), pts(0)[-1]], .05, "#fff3dc").grass(0, .8, .6)
    s.pic("hammock", hammock, 28)
    s.pic("log", lambda a: (a.cyl(.55, 3.6, "#9a6a44", 0, .55, 0, rz=90, n=14), a.cyl(.5, .1, "#e9c998", 1.82, .55, 0, rz=90, n=14), a.ring(.3, .04, "#c99a62", 0, 0, 0) if False else a, a.ball(.4, "#6fc07a", -.8, 1, .1, sx=1.6, sy=.4), a.grass(-1.8, .5, .5), a.grass(1.2, .6, .5)), 33, -20)
    s.pic("sign", lambda a: (a.box(.26, 3, .26, "#8a5a36"), a.poly([(-1.4, 0), (1, 0), (1.5, .34), (1, .68), (-1.4, .68)], .18, "#c48d55", .1, 2, .2), a.poly([(-.36, 0), (.36, 0), (0, .5)], .1, "#ff8f6b", -.6, 2.08, .34), a.box(2.2, .6, .16, "#c48d55", 0, 1.2, .18), a.cyl(.2, .1, "#4fae72", 0, 1.5, .3, rx=90), a.grass(.4, .2, .6), a.flower(-.5, .3, .7, "#ffffff")), 34)
    def owl(a): a.turned([(0, 0), (.6, 0), (.44, .5), (.4, 2.4), (.5, 2.7), (0, 2.7)], "#8a5a36").cyl(.4, .1, "#e9c998", 0, 2.7, 0).ball(.55, "#a0713e", 0, 3.4, 0, sy=1.2, n=16).ball(.4, "#e9c998", 0, 3.24, .26, sy=1.1, n=12); [a.ball(.22, "#fff3dc", q * .2, 3.76, .42, n=12).ball(.12, INK, q * .2, 3.76, .6, n=8).cone(.13, .3, "#a0713e", q * .34, 3.9, 0, 6).ball(.3, "#8a5a36", q * .5, 3.3, 0, sy=1.5, sx=.5, n=10) for q in (-1, 1)]; a.cone(.08, .16, "#ffb02e", 0, 3.5, .6, 5).grass(-.6, .4, .6).grass(.7, .3, .5)
    s.pic("owl", owl, 34)
    def pond(a): a.ball(5.4, "#7fc97a", 0, -.1, 0, sy=.05).ball(5, "#5aa8dc", 0, 0, 0, sy=.05).ball(3.6, "#74bce8", -.4, .05, .3, sy=.05); [a.box(.62, .16, 2, "#c48d55", -4.6 + i * .68, .7, 1) for i in range(6)]; [a.cyl(.13, 1.1, "#8a5a36", x, -.1, z, n=7) for x in (-4.6, -1.3) for z in (.2, 1.9)]; [a.ball(.6, "#6fc07a", x, .26, z, sy=.12).ball(.18, "#ff9fd0", x, .42, z, n=8) for x, z in ((1.6, 1.6), (2.8, .6))]; [a.cyl(.05, 1.8, "#4f9a60", 4 + i * .24, 0, -.6 + i * .2, n=5).cyl(.12, .5, "#8a5a36", 4 + i * .24, 1.4 + .2 * (i % 2), -.6 + i * .2, n=7) for i in range(4)]; a.rock(.6, "#a59cb5", -5, 0, -.4, seed=3)
    s.pic("pond", pond, 30, 0, 14)
    s.pic("pine1", lambda a: a.pine(0, 0, 11, PINE[0]).grass(-.8, .4, .6), 27).pic("pine2", lambda a: a.pine(0, 0, 8.4, PINE[1]).flower(.9, .5, .6, "#ffffff"), 28).pic("birch", lambda a: (a.turned([(0, 0), (.36, 0), (.24, 3), (.16, 6), (0, 6)], "#f3efe6"), [a.box(.26, .1, .1, "#5a5470", .06 * (-1) ** i, .8 + i * .7, .24) for i in range(6)], a.leaves(0, 5.8, 0, 1.6, "#9ad070", 7, 1.1)), 30)
    s.pic("rocks", lambda a: ([a.rock(r, c, x, 0, z, seed=i) for i, (x, z, r, c) in enumerate(((0, 0, 1.2, "#a59cb5"), (1.4, .3, .7, "#b9b3c4"), (-1.2, .5, .6, "#948ca6")))], a.ball(.4, "#6fc07a", -.2, 1.3, .3, sx=1.6, sy=.4), a.grass(2.2, .5, .6), a.flower(-2, .5, .6, "#8fa8ff")), 33)
    s.pic("fence", lambda a: ([a.cyl(.2, 1.7, "#8a5a36", -4 + i * 2.66, 0, 0, n=9) for i in range(4)], [a.pole((-4.4, y, .2), (4.4, y + .1 * (-1) ** i, .2), .13, "#b57d46") for i, y in enumerate((.55, 1.15))], a.grass(-2.4, .4, .6), a.grass(2.8, .4, .7), a.flower(.4, .4, .6, "#ffffff"), a.flower(.8, .3, .5, "#ffd23d")), 30)


def candy(s):
    PK, W, RD, MT, BL, YE, VI, CH = "#ff9fd0", "#fffaf4", "#ff5d6c", "#7be0b0", "#7ad0ff", "#ffd45c", "#b98cff", "#8a5236"
    ALL = [PK, MT, BL, YE, VI, "#ff8a6b"]
    def swirl(a, x, y, z, r, c, c2, d=.5):                                         # a lollipop's disc
        a.cyl(r, d, c, x, y, z, rx=90, n=30); a.line([(x + math.cos(t) * r * (.06 + .84 * t / 15), y + math.sin(t) * r * (.06 + .84 * t / 15), z + d / 2 + .02) for t in np.linspace(0, 15, 70)], r * .085, c2, n=6)
        a.line([(x + math.cos(t) * r * .8, y + math.sin(t) * r * .8, z + d / 2 + .1) for t in np.linspace(1.8, 2.6, 6)], r * .05, "#ffffff")
    def lolly(a, x, z, h, c, c2=W, y=0): r = h * .24; a.cyl(h * .025, h * .8, W, x, y, z, n=10); swirl(a, x, y + h - r, z, r, c, c2, h * .08); [a.poly([(0, 0), (q * h * .11, h * .05), (q * h * .11, -h * .05)][::-q], .1, c2 if c2 != W else c, x, y + h * .48, z + .1) for q in (-1, 1)]
    def cane(a, x, z, h, d=1, y=0, c=RD):
        r = h * .055; R = h * .16; P = [(x, y + t, z) for t in np.linspace(0, h - R, 12)] + [(x + d * (R - math.cos(g) * R), y + h - R + math.sin(g) * R, z) for g in np.linspace(.2, math.pi * 1.06, 10)]
        for i in range(len(P) - 1): a.pole(P[i], P[i + 1], r, c if i % 2 else W, n=12)
        a.ball(r, c, *P[-1], n=10)
    def gum(a, x, z, r, c, y=0): a.dome(r, c, x, y, z, 1.25, 20); [a.ball(r * .06, "#ffffff", x + math.sin(g) * math.cos(e) * r * 1.0, y + math.sin(e) * r * 1.25, z + math.cos(g) * math.cos(e) * r * 1.0, n=6) for i in range(20) for g, e in [(-1.3 + (i * 1.7) % 2.6, .12 + (i * .37) % 1.2)]]
    def cream(a, x, y, z, r, c, n=4, cherry=True):                                 # piped, in rounds
        for i in range(n): k = 1 - i / n; [a.ball(r * .36 * (k * .6 + .4), c, x + math.sin(g) * r * .66 * k, y + r * .42 * i + r * .15, z + math.cos(g) * r * .66 * k, sy=.8, n=10) for g in np.linspace(0, math.tau, 9)[:-1] + i * .35]
        a.ball(r * .3, c, x, y + r * .42 * n, z); a.ball(r * .24, RD, x, y + r * (.42 * n + .32), z) if cherry else a
    def cupcake(a, x, z, h, c, y=0, wrap=BL):
        r = h * .34; a.cyl(r * .78, h * .4, wrap, x, y, z, top=r, n=22); [a.pole((x + math.sin(g) * r * .8, y, z + math.cos(g) * r * .8), (x + math.sin(g) * r * 1.01, y + h * .4, z + math.cos(g) * r * 1.01), h * .012, shade(wrap, .8), n=5) for g in np.linspace(-1.4, 1.4, 10)]; cream(a, x, y + h * .4, z, r * 1.08, c, 4)
        [a.box(h * .02, h * .06, h * .02, a.pick(ALL), x + math.sin(g) * r * .9, y + h * (.46 + .08 * (i % 4)), z + math.cos(g) * r * (.95 - .12 * (i % 4)), rz=a.rnd(-80, 80)) for i, g in enumerate(np.linspace(-1.2, 1.2, 14))]
    def cone(a, x, z, h, cols, y=0):                                               # an ice cream
        a.turned([(0, 0), (h * .2, h * .52), (h * .21, h * .56), (0, h * .56)], "#e9a85a", x, y, z); [a.line([(x + math.sin(g + k * t) * h * .2 * t, y + h * .52 * t, z + math.cos(g + k * t) * h * .2 * t + .02) for t in np.linspace(.1, 1, 7)], h * .008, "#c9803a", n=5) for g in np.linspace(-1.4, 1.4, 6) for k in (-.7, .7)]
        for i, c in enumerate(cols): a.ball(h * .19 * (1 - .1 * i), c, x + h * .03 * (-1) ** i, y + h * (.62 + .19 * i), z, sy=.92); [a.ball(h * .055, c, x + math.sin(g) * h * .18 * (1 - .1 * i), y + h * (.56 + .19 * i), z + math.cos(g) * h * .18, n=8) for g in np.linspace(-1.4, 1.4, 7)]
        a.pole((x + h * .1, y + h * (.7 + .16 * len(cols)), z), (x + h * .2, y + h * (.86 + .16 * len(cols)), z), h * .03, CH)
    def tree(a, x, z, h, c, y=0): a.cyl(h * .035, h * .6, W, x, y, z, n=8); a.leaves(x, y + h * .7, z, h * .26, c, 7, h * .16)           # candyfloss
    def far(a):
        q = np.random.default_rng(19)
        for i, x in enumerate(np.linspace(-150, 150, 13)):                         # mountains of ice cream, sauce running down
            r, h = q.uniform(15, 22), q.uniform(24, 42); c = mix(ALL[int(q.integers(6))], "#ffe9f6", .45); X = x + q.uniform(-4, 4); prof = [(r, 0), (r * .94, h * .22), (r * .74, h * .5), (r * .46, h * .78), (r * .2, h * .95), (0, h)]; a.turned(prof, c, X, -2, -60, 30)
            sc = mix(a.pick([CH, RD, YE]), "#ffe9f6", .25); yy = [p[1] for p in prof][::1]; rr = [p[0] for p in prof]; rad = lambda t: float(np.interp(t * h, yy, rr)); a.turned([(rad(t) * 1.03 + .3, t * h) for t in np.linspace(.68, 1, 8)], sc, X, -2, -60, 30)
            [a.line([(X + math.sin(g) * (rad(t) * 1.02 + .3), t * h - 2, -60 + math.cos(g) * (rad(t) * 1.02 + .3)) for t in np.linspace(.74, b, 7)], r * .1, sc, n=12) and a.ball(r * .125, sc, X + math.sin(g) * (rad(b) * 1.02 + .3), b * h - 2, -60 + math.cos(g) * (rad(b) * 1.02 + .3), n=12) for g, b in zip(np.linspace(-1.35, 1.35, 9), q.uniform(.36, .64, 9))]; a.ball(r * .13, RD, X, h - 1, -60)
        f = lambda x: 8 + 4.4 * math.sin(x / 24 + 2) + 2 * math.sin(x / 8.6); slope(a, f, -154, 154, -14, -2, ["#ffc6e6", "#fbb9de", "#ffd4ee"], seed=4)
        for i in range(48): x = -150 + i * 6.4 + q.uniform(-1, 1); c = ALL[i % 6]; y = f(x) - .8; [lambda: lolly(a, x, -12, q.uniform(7, 12), c, W, y), lambda: tree(a, x, -12, q.uniform(6, 9), mix(c, W, .3), y), lambda: cane(a, x, -12, q.uniform(6, 10), (-1) ** i, y), lambda: gum(a, x, -12, q.uniform(1.6, 2.8), c, y)][i % 4]()
        for X in (-96, 60):                                                        # gingerbread castles
            y = f(X) - 2; G_ = "#c9824a"; a.box(18, 9, 6, G_, X, y, -9); [a.cyl(3, h, G_, X + d, y, -8, n=20).cone(3.8, 6, PK if d else BL, X + d, y + h, -8, 20).ball(.7, W, X + d, y + h + 6.2, -8) for d, h in ((-9, 13), (9, 13), (0, 18))]; [a.ball(.6, W, X - 8.6 + i * 1.2, y + 9.1, -6, n=8) for i in range(15)]; [a.ball(.5, a.pick(ALL), X - 7 + i * 2, y + 6.4, -5.9, n=8) for i in range(8)]; a.poly([(-1.8, 0), (1.8, 0), (1.8, 3), (0, 4.8), (-1.8, 3)], .3, CH, X, y, -4.9); [a.box(1.2, 1.8, .2, "#ffe29a", X + d, y + 9, -4.94, lit=True) for d in (-9, 0, 9)]
        f2 = lambda x: 4 + 2.4 * math.sin(x / 17 + 4) + 1.2 * math.sin(x / 6); slope(a, f2, -154, 154, 2, -2, ["#fff0c0", "#ffe7ab", "#fff7d6"], seed=6)
        for i in range(40): x = -150 + i * 7.7 + q.uniform(-1.4, 1.4); c = ALL[(i * 5) % 6]; y = f2(x) - .8; [lambda: gum(a, x, 4, q.uniform(1, 2), c, y), lambda: cupcake(a, x, 4, q.uniform(3.4, 5), mix(c, W, .3), y, ALL[(i * 3 + 1) % 6]), lambda: tree(a, x, 3, q.uniform(4, 6), mix(c, W, .3), y), lambda: cone(a, x, 4, q.uniform(4, 6), [c, W], y - .6)][i % 4]()
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    def house(a):                                                                  # gingerbread
        G_ = "#c9824a"; a.box(7, 4.4, 5.4, G_).gable(8.6, 3.6, 6.4, "#a8643a", 0, 4.4, 0, over=.08); P = [(-4.6, 4.3), (0, 8.5), (4.6, 4.3)]
        for i in range(19): t = i / 9; k = int(min(t, 1)); u = t - k; x = P[k][0] + (P[k + 1 if k < 2 else 2][0] - P[k][0]) * u if t < 1 else (t - 1) * 4.6; y = 4.3 + 4.2 * (1 - abs(x) / 4.6); a.ball(.42, W, x, y, 3.3, n=10)
        for i in range(13): x = -3.6 + i * .6; [a.ball(.24, ALL[(i + j) % 6], x * (1 - j * .2), 5.2 + j * 1.0 - 0, 0) for j in range(0)]
        for i in range(8): x = -3 + i * .86; a.ball(.2, ALL[i % 6], x, 4.2, 2.8, n=9)
        for q in (-1, 1): cane(a, q * 3.7, 3.2, 4.4, q); a.window(q * 2.2, 1.6, 2.76, 1.2, 1.3, W, sill=W); a.ball(.3, RD, q * 2.2, 3.3, 2.8, n=9)
        a.door(0, 0, 2.76, 1.6, 2.8, CH, W, True, knob=YE); a.poly([(.5 * math.sin(g) ** 3, .1 * (4.2 * math.cos(g) - 1.6 * math.cos(2 * g) - .6 * math.cos(3 * g))) for g in np.linspace(0, math.tau, 25)[:-1]][::-1], .2, RD, 0, 5.8, 3.3); a.cyl(.6, 2.4, W, 2.4, 6.2, -.6, n=14); [a.cyl(.63, .3, RD, 2.4, 6.4 + i * .7, -.6, n=14) for i in range(3)]; a.ball(.74, W, 2.4, 8.7, -.6, sy=.5); [gum(a, x, 3.8, .5, c) for x, c in ((-5, MT), (5, YE), (-1.8, PK), (1.8, BL))]; [a.cyl(.5, .16, ALL[i % 6], .3 * (-1) ** i, 0, 3.6 + i * .7, n=14) for i in range(4)]
    s.pic("house", house, 30, -14)
    s.pic("lolly1", lambda a: (lolly(a, 0, 0, 8.6, "#ff7fc0"), gum(a, 1.3, .5, .6, MT), gum(a, -1.2, .6, .45, YE)), 30).pic("lolly2", lambda a: (lolly(a, 0, 0, 7.6, BL, YE), gum(a, -1.2, .5, .55, PK)), 30).pic("lolly3", lambda a: (lolly(a, -.8, 0, 6.4, VI, W), lolly(a, 1.6, .4, 4.8, "#ff9d4a", W)), 31)
    s.pic("cane1", lambda a: (cane(a, 0, 0, 7), cane(a, .2, .5, 4.6, -1, 0, MT), gum(a, 1.1, .7, .5, VI)), 30).pic("cane2", lambda a: (cane(a, 0, 0, 5.4, -1), a.box(1.6, .5, .3, MT, 0, 2.4, .3), [a.poly([(0, 0), (q * 1, .6), (q * 1, -.4)][::-q], .2, MT, 0, 2.7, .44) for q in (-1, 1)]), 31)
    s.pic("cake1", lambda a: (cupcake(a, 0, 0, 6, PK, 0, BL), gum(a, 2.6, .8, .6, YE), gum(a, -2.5, .9, .5, MT)), 31).pic("cake2", lambda a: cupcake(a, 0, 0, 4.6, W, 0, VI), 32)
    def big(a):                                                                    # a layer cake, a slice missing
        for i, (r, h, c, y) in enumerate(((5, 2.6, "#ffe3b0", .4), (3.8, 2.2, PK, 3.1), (2.6, 2, "#ffe3b0", 5.4))): a.cyl(r, h, c, 0, y, 0, n=36).cyl(r + .06, .5, W, 0, y + h * .4, 0, n=36).cyl(r + .16, .5, [PK, W, CH][i], 0, y + h - .2, 0, n=36); [a.ball(.34, [PK, W, CH][i], math.sin(g) * (r + .02), y + h - .4 - .3 * (j % 2), math.cos(g) * (r + .02), sy=1.4, n=9) for j, g in enumerate(np.linspace(-1.5, 1.5, int(r * 4)))]; [a.ball(.3, W, math.sin(g) * (r - .3), y + h + .4, math.cos(g) * (r - .3), n=9) for g in np.linspace(-1.5, 1.5, int(r * 2.4))]
        a.cyl(6, .4, "#dfe5f2", n=40); [a.cyl(.12, 1.2, [BL, YE, MT][i % 3], -1.4 + i * .7, 7.8, .5 * (i % 2), n=8).ball(.17, "#ffcf5a", -1.4 + i * .7, 9.2, .5 * (i % 2), sy=1.5, lit=True, glow="#ffe08a", n=8) for i in range(5)]; [a.ball(.36, RD, math.sin(g) * 4.4, 3.6, math.cos(g) * 4.4, n=10) for g in (-1, -.3, .4, 1.1)]
    s.pic("big", big, 28, 0, 7)
    def donut(a): a.ring(1.7, .85, "#e6a85c", 0, 2.4, 0, n=32).ring(1.7, .8, PK, 0, 2.4, .18, n=32); [a.push() and a.box(.13, .4, .1, ALL[i % 6], 0, -.2, 0).pop(math.cos(g) * (1.7 + .3 * math.sin(i * 2.3)), 2.4 + math.sin(g) * (1.7 + .3 * math.sin(i * 2.3)), .96, tilt=i * 47) for i, g in enumerate(np.linspace(0, math.tau, 25)[:-1])]; gum(a, -2.4, .5, .5, MT); gum(a, 2.5, .6, .6, VI)
    s.pic("donut", donut, 32, -14)
    s.pic("cone1", lambda a: (cone(a, 0, 0, 7.4, [PK, "#fff0c0", MT]), gum(a, 1.4, .5, .5, BL), gum(a, -1.3, .6, .6, YE)), 31)
    def macaron(a): [a.cyl(1.2, .4, c, .1 * (-1) ** i, i * 1.12 + .02, 0, n=26).dome(1.2, c, .1 * (-1) ** i, i * 1.12 + .74, 0, .28, 26).cyl(1.24, .2, shade(c, .88), .1 * (-1) ** i, i * 1.12 + .3, 0, n=26).cyl(1.1, .3, W, .1 * (-1) ** i, i * 1.12 + .44, 0, n=26).cyl(1.24, .14, shade(c, .88), .1 * (-1) ** i, i * 1.12 + .68, 0, n=26) for i, c in enumerate((PK, MT, YE, VI))]; a.cyl(1.2, .5, BL, 2.7, 0, .4, n=26).dome(1.2, BL, 2.7, .5, .4, .28)
    s.pic("macaron", macaron, 32)
    def fountain(a):                                                               # of chocolate
        a.cyl(3.6, 1, "#e9a85a", n=34).cyl(3.3, .1, CH, 0, .96, 0, n=34); [a.box(.1, 1, .1, "#c9803a", math.sin(g) * 3.6, 0, math.cos(g) * 3.6) for g in np.linspace(-1.4, 1.4, 12)]
        for r, y, y0 in ((2.3, 2.7, 1), (1.5, 4.3, 3.1), (.85, 5.6, 4.7)):              # sheets of it, folding over every tier
            n = 60; V = []; [V.append((math.sin(g) * R, Y, math.cos(g) * R)) for k_, (R0, Y) in enumerate(((r * .3, y + .42), (r, y + .26), (r + .22, y - .1), (r + .3, (y + y0) / 2), (r + .26, y0))) for g in np.linspace(0, math.tau, n + 1) for R in [R0 * (1 + (.035 * k_ * math.sin(g * 15) if k_ > 1 else 0))]]
            G_ = {}; [G_.setdefault((0, 1)[math.sin(np.linspace(0, math.tau, n + 1)[i] * 15 + .3) > .2], []).extend([(A, A + n + 1, A + 1), (A + 1, A + n + 1, A + n + 2)]) for k_ in range(4) for i in range(n) for A in [k_ * (n + 1) + i]]
            for m, f in G_.items(): mesh(a, V, f, ("#7d4a30", "#a5683f")[m], 60)
            a.cyl(.4, y - y0, "#e9a85a", 0, y0, 0)
        a.ball(.5, CH, 0, 6.2, 0); [a.ball(.4, c, math.sin(g) * 4.3, .34, math.cos(g) * 4, n=10) for g, c in ((-.9, RD), (.8, PK), (1.1, W))]
    s.pic("fountain", fountain, 31, 0, 8)
    s.pic("gums", lambda a: [gum(a, x, z, r, c) for x, z, r, c in ((-2.4, 0, 1.1, MT), (-.4, .5, .8, YE), (1.6, 0, 1.3, "#ff8a9c"), (3.2, .5, .7, BL), (-1.3, 1.1, .45, VI))], 33)
    s.pic("floss1", lambda a: (tree(a, 0, 0, 7.6, "#ffb8e0"), gum(a, 1, .5, .5, BL)), 29).pic("floss2", lambda a: (tree(a, 0, 0, 6.4, "#b8dcff"), gum(a, -1, .5, .5, YE)), 30)
    s.pic("choc", lambda a: (a.box(2.6, 4, .5, CH, 0, 0, 0, r=.08), [a.box(.7, .78, .16, "#a5683f", -.8 + (i % 3) * .8, 2.1 + (i // 3) * .9, .26, r=.08) for i in range(6)], a.box(2.8, 1.7, .66, RD, 0, 0, 0, r=.04), a.box(2.84, .3, .68, W, 0, .5, 0), a.poly([(-1.42, 0), (1.42, 0), (1.42, .3), (1.1, .56), (.8, .26), (.4, .6), (0, .28), (-.4, .62), (-.8, .24), (-1.1, .5), (-1.42, .3)], .7, "#e8ebf3", 0, 1.68, 0), gum(a, 2, .3, .5, MT), gum(a, -1.9, .4, .4, YE)), 32, -14)
    s.pic("fence", lambda a: ([cane(a, -4.2 + i * 1.4, 0, 1.9, 1 if i % 2 else -1) for i in range(7)], a.pole((-4.7, .7, 0), (4.7, .7, 0), .1, PK), [gum(a, -3.5 + i * 2.8, .5, .34, ALL[i]) for i in range(3)]), 31)


def toys(s):
    R, Y, B, G_, V, O, W, WD = "#ff5d6c", "#ffc928", "#4a9dff", "#3fd07f", "#b98cff", "#ff9d2e", "#fffaf0", "#d9a066"; ALL = [R, Y, B, G_, V, O]
    def mark(a, k, x, y, z, r, c):
        if k == 0: a.cyl(r, .1, c, x, y, z, rx=90, n=22)
        elif k == 1: a.poly([(-r, -r * .8), (r, -r * .8), (0, r)], .1, c, x, y, z)
        elif k == 2: a.poly([(math.sin(i * math.pi / 5) * (r * 1.15 if i % 2 == 0 else r * .5), math.cos(i * math.pi / 5) * (r * 1.15 if i % 2 == 0 else r * .5)) for i in range(10)][::-1], .1, c, x, y, z)
        elif k == 3: a.poly([(r * .066 * 16 * math.sin(g) ** 3, r * .072 * (13 * math.cos(g) - 5 * math.cos(2 * g) - 2 * math.cos(3 * g) - math.cos(4 * g))) for g in np.linspace(0, math.tau, 25)[:-1]][::-1], .1, c, x, y, z)
        else: a.ring(r * .74, r * .24, c, x, y, z)
    def cube(a, x, y, z, w, c, k): a.box(w, w, w, c, x, y, z, r=w * .06).box(w * .78, w * .78, .06, W, x, y + w * .11, z + w / 2, r=.03); mark(a, k, x, y + w / 2, z + w / 2 + .08, w * .24, c)
    def crayon(a, x, y, z, h, c, tilt=0): a.push(); r = h * .07; a.cyl(r, h * .74, c, 0, 0, 0, n=16).cyl(r * 1.02, h * .5, shade(c, 1.25), 0, h * .12, 0, n=16).cyl(r * 1.03, h * .03, INK, 0, h * .16, 0, n=16).cyl(r * 1.03, h * .03, INK, 0, h * .56, 0, n=16).cone(r * .92, h * .2, c, 0, h * .74, 0, 16); a.pop(x, y, z, tilt=tilt)
    def brick(a, x, y, z, n, c, h=1, u=1.0): a.box(n * u, h * u, u * 1.4, c, x, y, z, r=.05 * u); [a.cyl(u * .3, u * .2, shade(c, 1.1), x + (i - (n - 1) / 2) * u, y + h * u, z + q * u * .35, n=14) for i in range(n) for q in (-1, 1)]
    def rings(a, x, y, z, h): u = h / 6.6; a.cyl(2.3 * u, .5 * u, WD, x, y, z, n=28).cyl(.3 * u, 5.6 * u, WD, x, y + .4 * u, z); [a.ring((1.7 - i * .22) * u, .52 * u, c, x, y + (1 + i * .98) * u, z, flat=True, n=28) for i, c in enumerate((R, O, Y, G_, B))]; a.ball(.6 * u, V, x, y + 6 * u, z)
    def far(a):
        q = np.random.default_rng(21); P = lambda c, k=.42: mix(c, "#e6ecff", k)
        x = -154; i = 0                                                            # a row of giant books at the back, crayons and towers of blocks before them
        while x < 154:
            w = q.uniform(5, 9); h = q.uniform(32, 52); c = P(ALL[int(q.integers(6))], .5)
            a.box(w, h, 8, c, x + w / 2, -2, -60, r=.4).box(w * 1.02, 1.6, 8.1, shade(c, 1.24), x + w / 2, h * .16, -60).box(w * 1.02, 1.6, 8.1, shade(c, 1.24), x + w / 2, h * .8, -60); mark(a, i % 5, x + w / 2, h * .52, -55.9, w * .26, shade(c, 1.3)); x += w + .4; i += 1
        for i in range(19):
            x = -148 + i * 16.4; c = P(ALL[(i * 5) % 6], .22); k = i % 4
            if k == 0: [cube(a, x + dx, -2 + dy, -22, 9, P(ALL[(i + j) % 6], .22), (i + j) % 5) for j, (dx, dy) in enumerate(((-4.7, 0), (4.7, 0), (0, 9)))]
            elif k == 1: [crayon(a, x + (j - 1.5) * 3.6, -2, -20 + j % 2, 20 + 5 * ((j * 3 + i) % 3), P(ALL[(i + j) % 6], .15)) for j in range(4)]
            elif k == 2: a.box(10, 14, 8, c, x, -2, -22).box(10.4, 1.4, 8.4, W, x, 11, -22); [a.cyl(2.5, 18, P(W, .1), x + d, -2, -20, n=20).cone(3.3, 7, P(ALL[(i + 2) % 6], .15), x + d, 16, -20, 20).ball(.7, Y, x + d, 23.4, -20) for d in (-6, 6)]; a.crenels(10, x, 12.4, -18.4, 8, c, 1.2, 1.4, .8).poly([(-2, 0), (2, 0), (2, 4), (0, 6), (-2, 4)], .2, "#5a5470", x, -2, -17.9)
            else: rings(a, x, -2, -22, 21)
        f2 = lambda x: 3.4 + 2 * math.sin(x / 17 + 1); slope(a, f2, -154, 154, 2, -2, ["#c4efc0", "#b8e6b4", "#d0f7cc"], seed=6)
        for i in range(34): x = -148 + i * 9; y = f2(x) - .8; c = ALL[(i * 5) % 6]; [lambda: cube(a, x, y, 4, 3.4, c, i % 5), lambda: a.ball(1.9, c, x, y + 1.8, 4).ring(1.8, .24, W, x, y + 1.8, 4.6), lambda: (brick(a, x, y, 4, 4, c), brick(a, x + .6, y + 1, 4, 2, ALL[(i + 1) % 6])), lambda: a.tree(x, 4, 5, a.pick(["#6fd08a", "#8fe0a0"]), WD, y=y)][i % 4]()
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    s.pic("blocks", lambda a: (cube(a, -2.4, 0, 0, 4.2, R, 2), cube(a, 2.1, 0, .2, 4.2, B, 0), cube(a, -.2, 4.2, 0, 4, Y, 3), cube(a, 5.6, 0, .8, 2.4, G_, 1)), 30, -12, 4).pic("cube", lambda a: cube(a, 0, 0, 0, 3, V, 2), 32, 16, 5)
    def bear(a):
        C, D = "#c98a5a", "#f3d3a8"; a.ball(1.9, C, 0, 2, 0, sy=1.05, sz=.9).ball(1.3, D, 0, 1.9, .9, sy=1.05, sz=.7).ball(1.5, C, 0, 4.6, .1, sy=.9, sz=.9); [a.ball(.6, C, q * 1.2, 5.7, 0, sz=.6).ball(.36, D, q * 1.2, 5.7, .3, sz=.5).ball(.75, C, q * 1.5, .7, 1.2, sy=.9, sz=1.3).ball(.46, D, q * 1.55, .75, 2.1, sz=.4).ball(.16, INK, q * .52, 4.9, 1.36, n=9).ball(.06, "#ffffff", q * .52 + .05, 4.97, 1.5, n=6) for q in (-1, 1)]; a.line([(-1.7, 3, .2), (-2.5, 2.4, .7), (-2.4, 1.7, 1.2)], .5, C, n=10).line([(1.7, 3, .2), (2.5, 2.4, .7), (2.4, 1.7, 1.2)], .5, C, n=10).ball(.62, D, 0, 4.3, 1.2, sy=.8, sz=.7).ball(.2, INK, 0, 4.55, 1.66, sx=1.3, n=9).line([(0, 4.4, 1.7), (0, 4.15, 1.7), (-.24, 4, 1.62)], .04, INK).line([(0, 4.15, 1.7), (.24, 4, 1.62)], .04, INK)
        [a.poly([(0, 0), (q * .9, .5), (q * .9, -.5)][::-q], .3, R, 0, 3.4, 1.4) for q in (-1, 1)]; a.ball(.22, R, 0, 3.4, 1.5)
    s.pic("bear", bear, 32, 8)
    def robot(a):
        a.box(2.6, 2.8, 1.8, B, 0, 2.2, 0, r=.16).box(1.6, 1.3, .1, W, 0, 3, .92).cyl(.4, .1, R, -.3, 3.7, .98, rx=90).cyl(.16, .1, Y, .46, 3.4, .98, rx=90, lit=True, glow=Y).cyl(.16, .1, G_, .46, 3.8, .98, rx=90, lit=True, glow=G_).cyl(.4, .4, "#c9ced9", 0, 5, 0).box(2.2, 1.8, 1.6, O, 0, 5.3, 0, r=.2); [a.cyl(.36, .14, W, q * .5, 6.3, .8, rx=90, lit=True).cyl(.17, .18, INK, q * .5, 6.3, .84, rx=90).cyl(.26, .4, "#c9ced9", q * 1.2, 6.2, 0, rz=90).box(.8, 1.7, .9, "#c9ced9", q * .7, .5, 0, r=.08).box(1.1, .6, 1.5, R, q * .7, 0, .2, r=.14).cyl(.26, 1.8, "#c9ced9", q * 1.7, 2.6, 0).ring(.36, .15, R, q * 1.7, 2.4, 0) for q in (-1, 1)]; [a.box(.2, .3, .06, INK, -.5 + i * .33, 5.6, .82) for i in range(4)]; a.cyl(.06, .8, "#c9ced9", 0, 7.1, 0).ball(.22, R, 0, 8, 0, lit=True, glow=R); a.cyl(.12, .6, Y, 1.4, 3.6, -.7, rz=90).ring(.36, .11, Y, 1.9, 3.6, -.7)
    s.pic("robot", robot, 31, -10)
    s.pic("rings", lambda a: rings(a, 0, 0, 0, 7.4), 31, 0, 8)
    def duck(a): a.ball(2, Y, 0, 1.5, 0, sx=1.3, sy=.8).ball(1.25, Y, 1.2, 3.4, 0).poly([(0, 0), (1.1, .5), (.5, 1.1), (0, .9)][::1], 1.6, Y, -2.9, 1.6, 0).ball(.8, "#ffb71c", -.4, 1.8, 1.2, sx=1.4, sy=.75, sz=.5).ball(.5, O, 2.4, 3.2, .1, sx=1.2, sy=.45, n=12).ball(.2, INK, 1.6, 3.9, 1.06, n=9).ball(.07, "#ffffff", 1.66, 3.98, 1.24, n=6)
    s.pic("duck", duck, 32)
    def horse(a): a.line([(-3, .9, 1), (-2, .3, 1), (0, .1, 1), (2, .3, 1), (3, .9, 1)], .24, R).line([(-3, .9, -1), (-2, .3, -1), (0, .1, -1), (2, .3, -1), (3, .9, -1)], .24, R).box(.3, .16, 2.2, R, -1.8, .4, 0).box(.3, .16, 2.2, R, 1.8, .4, 0); [a.pole((x, 2.6, z), (x * 1.3, .4, z * 1.2), .26, WD, n=10) for x in (-1.2, 1.2) for z in (-.6, .8)]; a.ball(1.1, WD, 0, 3, 0, sx=1.6, sy=.85, sz=.9).pole((1.2, 3.2, 0), (2, 5, 0), .6, WD, n=14).ball(.62, WD, 2.4, 5.2, 0, sx=1.5, sy=.85).cone(.2, .5, WD, 1.9, 5.6, .3, 7).ball(.11, INK, 2.5, 5.4, .54, n=8); [a.ball(.36, "#8a5a36", 1.5 - i * .16 + .04, 5.6 - i * .5, -.1, n=9) for i in range(5)]; a.box(1.6, .5, 2.1, B, -.1, 3.6, 0, r=.2).box(1.62, .14, 2.12, Y, -.1, 3.7, 0).line([(-1.7, 3.3, 0), (-2.5, 3.4, 0), (-2.8, 2.4, 0)], .24, "#8a5a36").pole((1.9, 4.7, -1), (1.9, 4.7, 1), .1, R)
    s.pic("horse", horse, 31)
    def castle(a):                                                                 # built from studded bricks
        for j in range(5): [brick(a, -4.5 + i * 3 + (j % 2) * .6, j, 0, 3, ALL[(i * 2 + j) % 6]) for i in range(4) if not (i in (1, 2) and j < 3)]
        for x in (-6.2, 6.4): [brick(a, x, j, .2, 2, ALL[(j + int(x)) % 6]) for j in range(8)]; a.cone(1.7, 2.4, R if x < 0 else B, x, 8.2, .2, 4, ry=45).flag(x, 10.4, .2, Y, 1.6, 1.2)
        a.box(3.4, 3, .3, "#5a5470", .1, 0, -.4); brick(a, 0, 5, 0, 4, W); [brick(a, x, 0, 2, 2, c) for x, c in ((3.4, G_), (-3.2, Y))]; brick(a, -3.4, 1, 2, 1, R)
    s.pic("castle", castle, 30, 0, 8)
    def drum(a): a.cyl(1.9, 2.2, R, 0, .1, 0, n=30).cyl(2.02, .36, Y, 0, 0, 0, n=30).cyl(2.02, .36, Y, 0, 2.1, 0, n=30).cyl(1.8, .1, W, 0, 2.44, 0, n=30); [a.pole((math.sin(g) * 1.95, .36, math.cos(g) * 1.95), (math.sin(g + .2) * 1.95, 2.1, math.cos(g + .2) * 1.95), .05, W).pole((math.sin(g + .2) * 1.95, 2.1, math.cos(g + .2) * 1.95), (math.sin(g + .4) * 1.95, .36, math.cos(g + .4) * 1.95), .05, W) for g in np.linspace(-1.5, 1.1, 7)]; [a.pole((q * 1.2, 2.6, .6), (q * -.4 + .4, 3.7, .2), .08, WD).ball(.2, WD, q * -.4 + .4, 3.7, .2, n=9) for q in (-1, 1)]; a.cyl(.5, .3, Y, 3.4, 0, .4) if False else a
    s.pic("drum", drum, 32, 0, 8)
    def top(a): a.push(); a.turned([(0, 0), (.3, .5), (1.9, 2), (2.2, 2.6)], B, n=28).turned([(2.2, 2.6), (1.9, 3.2), (.6, 3.9), (0, 4)], R, n=28).turned([(2.02, 2.24), (2.24, 2.6), (2.04, 2.98)], Y, n=28).cyl(.16, 1.4, WD, 0, 3.9, 0).ball(.36, Y, 0, 5.4, 0); [mark(a, 2, math.sin(g) * 1.3, 3.5, math.cos(g) * 1.34, .26, W) for g in (-.6, 0, .6)]; a.pop(0, 0, 0, tilt=13)
    s.pic("top", top, 32, 0, 8)
    def jack(a): cube(a, 0, 0, 0, 3, V, 2); a.push(); a.box(3, .2, 3, V, 0, 0, 0); a.pop(-2, 4.3, 0, tilt=-70); a.line([(math.sin(t) * .62, 3 + t * .11, math.cos(t) * .62) for t in np.linspace(0, 24, 90)], .1, "#c9ced9").ball(1, "#ffe0c0", 0, 6.4, 0); [a.ball(.14, INK, q * .34, 6.6, .92, n=8).ball(.2, "#ff9fb0", q * .6, 6.2, .8, n=8).line([(q * .3, 7.2, 0), (q * 1.1, 7.8, 0), (q * 1.6, 7.1, 0)], .32, R if q < 0 else B).ball(.2, Y, q * 1.64, 6.9, 0, n=9) for q in (-1, 1)]; a.ball(.24, R, 0, 6.4, 1, n=10).line([(-.36, 6.1, .94), (0, 5.95, .98), (.36, 6.1, .94)], .05, INK); [a.cone(.4, .8, Y if i % 2 else G_, math.sin(g) * .7, 5.1, math.cos(g) * .7, 5) for i, g in enumerate(np.linspace(0, math.tau, 9)[:-1])]; a.pole((1.5, 1.5, .4), (2.2, 1.5, .4), .1, "#c9ced9").pole((2.2, 1.5, .4), (2.2, 2.2, .4), .1, "#c9ced9").ball(.22, R, 2.2, 2.3, .4, n=9)
    s.pic("jack", jack, 32)
    s.pic("crayons", lambda a: (a.box(5.4, 3, 1.8, Y, 0, 0, .3, r=.06), a.box(5.44, .5, 1.84, G_, 0, .4, .3), mark(a, 2, 0, 1.9, 1.26, .7, R), [crayon(a, -2.1 + i * .84, 1, 0, 4.6 + .3 * ((i * 2) % 3), ALL[i], (-1) ** i * 2) for i in range(6)], a.push(), crayon(a, 0, 0, 0, 4.4, B), a.pop(3.4, .32, 1.6, tilt=-84)), 32, -8, 5)
    def xylo(a): [a.pole((-3.6, .3, z0), (3.6, .3, z1), .2, WD) for z0, z1 in ((-1.4, -.7), (1.4, .7))]; [a.box(.74, .2, 3.4 - i * .24, ALL[i % 6], -3.1 + i * .9, .5, 0, r=.06).ball(.08, W, -3.1 + i * .9, .74, 1.2 - i * .08, n=6) for i in range(8)]; a.pole((-1.4, .9, 1.6), (1.4, 1.5, 1.2), .07, WD).ball(.3, R, 1.5, 1.5, 1.2, n=10)
    s.pic("xylo", xylo, 32, -10, 24)
    def ball(a): a.ball(2.2, W, 0, 2.2, 0, n=30); [mesh(a, [(2.23 * math.sin(g) * math.cos(e), 2.2 + 2.23 * math.sin(e), 2.23 * math.cos(g) * math.cos(e)) for g in (g0, g0 + .26, g0 + .52) for e in np.linspace(-1.57, 1.57, 13)], [t for u in range(2) for j in range(12) for p in [u * 13 + j] for t in ((p, p + 13, p + 1), (p + 1, p + 13, p + 14))], c, 60) for g0, c in zip(np.arange(-1.6, 1.6, 1.04) + .2, (R, B, Y, G_))]; a.cyl(.4, .1, R, 0, 4.36, 0)
    s.pic("ball", ball, 32, 0, 14)
    def plane(a): a.ball(1, R, 0, 0, 0, sx=2.8, sy=.95).cyl(.96, .5, Y, 2.3, 0, 0, rz=90).ball(.4, W, 2.8, 0, 0).box(1.5, .2, 6, Y, .4, .7, 0, r=.08).box(1.5, .2, 5, Y, .4, -.8, 0, r=.08); [a.pole((.4, -.7, z), (.4, .8, z), .08, WD) for z in (-2, 2)]; a.poly([(0, 0), (1, 0), (.2, 1.4), (-.4, 1.4)], .2, B, -2.8, .3, 0).box(.9, .16, 2.4, B, -2.4, .2, 0).ball(.5, "#cfeaff", -.6, .9, 0).box(.2, 3.2, .3, WD, 2.9, -1.6, 0); [a.wheel(.4, "#4a4660", 1, -1.6, z, .2, R) for z in (-.8, .8)]; mark(a, 2, -1.2, 0, .86, .46, W)
    s.pic("plane", plane, 30, 0, 5)
    def loco(a): a.box(4.6, .5, 2.2, WD, 0, .7, 0).cyl(.9, 2.6, B, .7, 2.1, 0, rz=90, n=22).cyl(.94, .3, Y, 1.9, 2.1, 0, rz=90, n=22).box(1.5, 2.4, 2, R, -1.4, 1.2, 0, r=.08).box(1.9, .3, 2.4, Y, -1.4, 3.6, 0, r=.08).box(.8, .8, .1, W, -1.4, 2.4, 1.02).cyl(.3, 1, G_, 1.3, 2.9, 0, top=.44).ball(.3, V, .2, 3.1, 0); [a.wheel(.56, Y, x, .56, 1.1, .24, R) for x in (-1.4, 0, 1.4)]
    s.pic("loco", loco, 31, 0, 4)
    for i, c in enumerate((Y, G_, V)): s.pic(f"wagon{i + 1}", lambda a, c=c, i=i: (a.box(3.4, .4, 2.1, WD, 0, .7, 0), a.box(3.2, .7, 1.9, c, 0, 1.1, 0, r=.08), [a.wheel(.5, R, x, .5, 1.04, .22, Y) for x in (-1, 1)], (cube(a, -.7, 1.7, 0, 1.3, R, 2), cube(a, .8, 1.7, 0, 1.2, B, 0)) if i == 0 else (a.ball(.8, "#ff9fc4", 0, 2.4, 0), a.ball(.5, Y, 1, 2.1, .3)) if i == 1 else (brick(a, 0, 1.75, 0, 3, O, 1, .9), brick(a, .4, 2.65, 0, 2, B, 1, .9))), 31, 0, 4)
    s.pic("track", lambda a: ([a.box(.5, .12, 2.6, "#c48d55", -3.6 + i * 1.2, 0, 0) for i in range(7)], [a.box(8.4, .16, .24, WD, 0, .12, z) for z in (-.9, .9)]), 28, 0, 6, crop=(-4.2, 4.2))
    def tree(a): a.cyl(1.2, .3, G_, n=20).cyl(.3, 2, WD, 0, .3, 0); [a.cone(2 - i * .4, 1.9, G_, 0, 1.7 + i * 1.2, 0, 20) for i in range(3)]; a.ball(.3, Y, 0, 6.2, 0)
    s.pic("tree", tree, 31).pic("rainbow", lambda a: [a.line([(math.cos(g) * (4.4 - i * .75), math.sin(g) * (4.4 - i * .75), 0) for g in np.linspace(0, math.pi, 25)], .37, c, n=10) for i, c in enumerate((R, O, Y, G_, B))], 29)
    s.pic("rail", lambda a: [cube(a, -4 + i * 1.62, 0, 0, 1.3 if i % 2 else 1.5, ALL[i], i % 5) for i in range(6)], 31, 0, 4)


SHEETS = {"desert": desert, "canyon": canyon, "camp": camp, "candy": candy, "toys": toys}
