# windfarm, mushrooms, fair, scrapyard, factory
from artkit import *
from land1 import cottage

GREENS = ("#6fb98a", "#82c78e", "#5fab80")


def country(a, seed, peaks=None, hills=("#a3d79a", "#98cf92", "#aede9f"), back=("#8fc6a4", "#85bd9c", "#99cfac"), kinds="round pine round", trees=GREENS, h0=22, h1=40, rock="#a9b8de", snowline=.62, n=(80, 60), homes=14, roofs=("#e0786a", "#d9925a")):
    """the usual far land: mountains, two rows of hills with trees and houses. Returns the front hill's crest"""
    q = np.random.default_rng(seed)
    for i, x in enumerate(np.linspace(-150, 150, 10)): peak(a, x + q.uniform(-8, 8), -46, q.uniform(26, 38), q.uniform(h0, h1), rock, "#ffffff", snowline, i + seed * 10, rough=.3)
    f = lambda x: 9 + 5 * math.sin(x / 25 + seed) + 2.4 * math.sin(x / 9 + seed); f2 = lambda x: 4.8 + 2.8 * math.sin(x / 18 + seed * 2) + 1.4 * math.sin(x / 6.5)
    slope(a, f, -154, 154, -12, -2, list(back), seed=seed); wood(a, f, -152, 152, -11, n[0], 5, 9, kinds, trees)
    slope(a, f2, -154, 154, 2, -2, list(hills), seed=seed + 1); wood(a, f2, -152, 152, 3, n[1], 4, 7, kinds, [shade(c, 1.12) for c in trees])
    for i in range(homes): x = -146 + i * 300 / homes + a.rnd(-3, 3); [cottage(a, x + k * 3.7, f2(x + k * 3.7) - 2.8, 7 + k * .5, 3.1, 2.1, "#fff6e4", a.pick(roofs), k) for k in range(1 + i % 3)]
    return f, f2


def windfarm(s):
    def far(a):
        f, f2 = country(a, 3, homes=12)
        for x in (-128, -96, -70, -34, 6, 38, 74, 108, 136):
            y = f(x) - 1; a.cyl(.62, 17, "#ffffff", x, y, -10, top=.34, n=10).box(1, 1, 2.2, "#ffffff", x, y + 16.6, -9.6); t0 = a.rnd(0, 120)
            for k in range(3): t = math.radians(t0 + k * 120); a.pole((x, y + 17.1, -8.2), (x + math.sin(t) * 8.6, y + 17.1 + math.cos(t) * 8.6, -8.2), .3, "#ffffff", n=5)
            a.ball(.8, "#ffd23d", x, y + 17.1, -8.2, n=8)
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    def mast(a):
        a.turned([(0, 0), (1.05, 0), (1.05, .5), (.74, .6), (.44, 15), (0, 15)], "#ffffff", 0, 0, 0, 22)
        for y in (4, 8.4, 12): r = .74 - .3 * y / 15; a.cyl(r + .02, .12, "#dbe2ee", 0, y, 0)
        for y in (1.6, 2.6): a.cyl(.72, .45, "#4f9fe0" if y < 2 else "#ff6b5d", 0, y, 0, top=.7)
        a.door(0, .5, .74, .7, 1.4, "#8a93ad", "#cfd6e4").box(1.4, .3, 1.2, "#b9c0cf", 0, 0, 1.4)
        a.box(1.3, 1.3, 3, "#ffffff", 0, 14.9, .2, r=.3).box(1.34, .22, 2.6, "#ff6b5d", 0, 15.3, .2).pole((-.3, 16.2, -.6), (-.3, 17, -.6), .05, "#5a5470").box(.6, .1, .1, "#5a5470", -.3, 17, -.6).box(1.7, .7, 1.4, "#8fd0b0", 2.4, 0, .6, r=.08).box(.1, .5, .1, "#ffd23d", 2.2, .1, 1.34)
    s.pic("mast", mast, 24, -14, 4)
    def rotor(a):
        for i in range(3):
            a.push(); a.poly([(-.34, .5), (-.62, 1.8), (-.5, 3.2), (-.2, 6.9), (0, 7.4), (.16, 6.9), (.3, 3), (.34, .5)][::-1], .2, "#ffffff").poly([(-.3, 5.9), (-.24, 6.5), (.19, 6.5), (.21, 5.9)][::-1], .24, "#ff6b5d").poly([(-.4, 4.4), (-.36, 4.9), (.23, 4.9), (.25, 4.4)][::-1], .24, "#ff6b5d").cyl(.32, .8, "#dbe2ee", 0, .3, 0, n=12)
            for p in a.m.parts[a.stack[-1]:]: t = math.radians(i * 120); c, q = math.cos(t), math.sin(t); p.v = p.v @ np.array([[c, q, 0], [-q, c, 0], [0, 0, 1]])
            a.stack.pop()
        a.cyl(.74, .6, "#dbe2ee", 0, 0, 0, rx=90, n=20).ball(.6, "#ffd23d", 0, 0, .4, n=16)
    s.pic("rotor", rotor, 24, 0, 0)
    def farm(a):
        a.box(6.6, 3.6, 5, "#fffaf0"); a.saddle(6.6, 2.6, 5, "#e0786a", 0, 3.6, 0, rows=5); [a.box(6.64, .06, 5.04, "#e6dcc8", 0, .4 + i * .5, 0) for i in range(6)]
        for x in (-2.2, 2.2): a.window(x, 1.4, 2.54, 1.2, 1.3, shutters="#4f9fe0", box="#ff8fc0")
        a.door(0, 0, 2.54, 1.3, 2.2, "#4f9fe0", "#ffffff", True).chimney(2.2, 4.8, -.6, 1.9).box(3, .16, 1.6, "#e0786a", 0, 2.7, 3.2); [a.cyl(.09, 2.7, "#fffaf0", x, 0, 3.8, n=6) for x in (-1.3, 1.3)]
        a.box(3.4, 2.2, 3, "#ffe9c4", -4.6, 0, -.4).saddle(3.4, 1.4, 3, "#c9685e", -4.6, 2.2, -.4, rows=3).window(-4.6, .8, 1.14, 1, .9).bush(4.2, 2.6, .8, "#5cb85a", "#ffd23d").bush(-6.8, 1.6, .8)
        [a.flower(-1.6 - i * .4, 3.2, .6 + .2 * (i % 2), ["#ff8fc0", "#ffd23d", "#ffffff"][i % 3]) for i in range(4)]
    s.pic("farm", farm, 28, -18)
    def washing(a):                                                               # sheets on a line, out in the wind
        for x in (-3.6, 3.6): a.cyl(.11, 3.2, "#a0713e", x, 0, 0, n=8).box(1.2, .12, .12, "#a0713e", x, 3, 0)
        a.line([(-3.6, 3.1, 0), (0, 2.8, 0), (3.6, 3.1, 0)], .04, "#6a5a48")
        for x, w, h, c in ((-2.4, 1.7, 1.7, "#ff9fc4"), (-.5, 1.5, 1.4, "#ffffff"), (1.1, .9, 1, "#7fc0f0"), (2.4, 1.2, 1.6, "#ffd86a")):
            n = 6; V = []; [V.append((x - w / 2 + w * i / n + .5 * (j / 4) ** 1.5 * h * .7, 2.9 - h * j / 4 + .12 * math.sin(i * 1.2 + j), .3 * math.sin(i * 1.1 + j * .8) * j / 4)) for j in range(5) for i in range(n + 1)]
            F_ = [t for j in range(4) for i in range(n) for p in [j * (n + 1) + i] for t in ((p, p + n + 1, p + 1), (p + 1, p + n + 1, p + n + 2))]; mesh(a, V, F_, c, 60); mesh(a, V, [t[::-1] for t in F_], c, 60)
            [a.box(.1, .24, .1, "#e8564e", x + q * w * .36, 2.82, 0) for q in (-1, 1)]
        a.turned([(0, 0), (.6, 0), (.76, .5), (.66, .5), (0, .2)], "#d9a066", .4, 0, .9).ball(.4, "#ffffff", .4, .55, .9, sy=.6).grass(-3, .4, .7).grass(3.2, .4, .6).flower(-1.4, .6, .5, "#ffffff")
    s.pic("washing", washing, 32)
    def sock(a): a.cyl(.09, 4.6, "#ffffff", 0, 0, 0, n=8).cyl(.3, .3, "#c3bcd6", 0, 0, 0); [a.push() and a.cyl(.52 - i * .07, .62, "#ff7a3c" if i % 2 == 0 else "#ffffff", 0, 0, 0, top=.45 - i * .07, n=14).pop(.2 + i * .6, 4.4 - i * .07, 0, tilt=-97) for i in range(5)]
    s.pic("sock", sock, 32)
    def sheep(a, d=1):
        for x, y, z, r in ((0, 1.1, 0, .8), (-.7, 1.1, 0, .62), (.65, 1.15, 0, .6), (0, 1.55, .1, .6), (-.4, 1.4, .4, .5), (.4, 1, .5, .5), (-.3, .9, .5, .5)): a.ball(r, "#fffdf6", x, y, z, n=14)
        for x, z in ((-.6, .3), (.5, .3), (-.5, -.3), (.6, -.3)): a.cyl(.11, .5, "#4a4158", x, 0, z, n=8)
        a.ball(.4, "#4a4158", 1.3, 1.35, .15, sx=1.2, n=14).ball(.17, "#4a4158", 1.1, 1.65, .5, sx=1.4, sy=.6, n=8).ball(.3, "#fffdf6", 1.12, 1.72, .1, n=10).ball(.09, "#ffffff", 1.55, 1.45, .46, n=7).ball(.05, INK, 1.6, 1.45, .53, n=6)
    s.pic("sheep", sheep, 34)
    def kite(c1, c2):
        def fn(a):
            for i, (p, q) in enumerate((((0, 1.5), (-1.1, .1)), ((1.1, .1), (0, 1.5)), ((-1.1, .1), (0, -2.1)), ((0, -2.1), (1.1, .1)))): a.poly([(0, .1), p, q], .1, (c1, c2, c2, c1)[i])
            a.pole((0, 1.6, .1), (0, -2.2, .1), .05, "#a0713e").pole((-1.2, .1, .1), (1.2, .1, .1), .05, "#a0713e"); a.line([(0, -2.1, 0), (.4, -3, 0), (-.2, -4, 0), (.5, -5, 0), (0, -6, 0)], .04, "#6a5a78")
            for i, (x, y) in enumerate(((.38, -3), (-.16, -4), (.46, -5), (0, -6))): a.poly([(0, 0), (-.5, .26), (-.5, -.26)], .08, (c1, c2)[i % 2], x, y).poly([(0, 0), (.5, -.26), (.5, .26)], .08, (c1, c2)[i % 2], x, y)
        return fn
    s.pic("kite1", kite("#ff6b5d", "#ffd23d"), 30).pic("kite2", kite("#4f9fe0", "#ffffff"), 30)
    s.pic("wall", lambda a: ([a.rock(.5, a.pick(["#b9b3c4", "#a7a1b5", "#c9c3cf", "#d4cfdb"]), -4.4 + i * .72 + (j % 2) * .3, j * .42, 0, 1, .72, .9, i * 7 + j) for j in range(3) for i in range(13)], [a.box(.3, .5, .7, "#a7a1b5", -4.4 + i * .5, 1.24, 0, rz=a.rnd(-9, 9)) for i in range(18)], a.grass(-3, .6, .7), a.grass(1.4, .6, .6), a.flower(3.2, .6, .7, "#ffd23d", "#ff9f1c"), a.flower(-.8, .6, .6, "#ffffff")), 30)
    def gate(a): [a.box(.3, 2, .3, "#a0713e", x, 0, 0) for x in (-2.2, 2.2)]; [a.box(4, .2, .14, "#fffaf0", 0, .3 + i * .42, .1) for i in range(4)]; a.box(4.2, .16, .12, "#fffaf0", 0, .85, .14, rz=16).box(.2, 1.6, .16, "#fffaf0", -1.9, .2, .12).box(.2, 1.6, .16, "#fffaf0", 1.9, .2, .12).grass(-2.8, .2, .8).grass(2.8, .2, .7)
    s.pic("gate", gate, 32)
    s.pic("bent", lambda a: (a.line([(0, 0, 0), (.2, 1.4, 0), (.9, 2.8, 0), (2, 3.8, 0)], .3, "#8a5a36"), a.line([(.7, 2.4, 0), (1.8, 2.6, .1), (2.8, 2.9, .1)], .16, "#8a5a36"), a.leaves(2.2, 4.4, 0, 1.4, "#6cc06a", 6, .6), a.leaves(3.6, 4.2, 0, 1.1, "#7fcc74", 5, .6), a.leaves(3, 3.2, .1, .9, "#5cb062", 5, .6), a.leaves(4.8, 4, 0, .7, "#8ad67c", 4, .6), a.grass(-.6, .4, .8), a.grass(.8, .5, .6)), 29)
    s.pic("flowers", lambda a: ([a.grass(-2 + i * .8, a.rnd(-.2, .2), a.rnd(.6, 1)) for i in range(6)], [a.flower(-2.2 + i * .42, .3 + a.rnd(0, .3), a.rnd(.6, 1.1), a.pick(["#ff6b7a", "#ffffff", "#ffd23d", "#8fa8ff"]), "#ffb02e") for i in range(11)]), 34)
    s.pic("hay", lambda a: (a.cyl(1.1, 1.7, "#efc75e", 0, 1.1, 0, rx=90, n=24), [a.ring(.9 - i * .24, .05, "#c9973a", 0, 1.1, .87) for i in range(4)], a.grass(-1.3, .4, .5), a.grass(1.3, .5, .6), a.ball(.3, "#efc75e", 1.6, .1, .6, sx=1.6, sy=.4)), 32, -24)


def shroom(a, x, y, z, h, cap, stem="#fff3dc", spots="#fffaf0", kind=0, tilt=0, door=False, lit=False):
    a.push(); R = h * (.52, .62, .4)[kind]; H = h * .62
    a.turned([(0, 0), (h * .17, 0), (h * .13, H * .3), (h * .1, H * .8), (h * .12, H * 1.05), (0, H * 1.05)], stem, 0, 0, 0, 20)
    for t in np.linspace(-1.1, 1.1, 5): a.pole((math.sin(t) * h * .165, .1, math.cos(t) * h * .165), (math.sin(t) * h * .108, H * .84, math.cos(t) * h * .108), h * .006, shade(stem, .84), n=5)
    a.turned([(h * .11, H * .74), (h * .24, H * .66), (h * .22, H * .72), (h * .11, H * .82)], shade(stem, 1.3), 0, 0, 0, 20)                         # a frill
    a.turned([(h * .1, H * .94), (R * .9, H * 1.0), (R, H * 1.04)], "#f0d5b4", 0, 0, 0, 28)
    for i in range(22): t = -1.6 + i * 3.2 / 21; a.pole((math.sin(t) * h * .13, H * .95, math.cos(t) * h * .13), (math.sin(t) * R * .95, H * 1.0, math.cos(t) * R * .95), h * .008, "#cfa67e", n=4)
    dome = {0: [(R, H * 1.02), (R * .99, H * 1.12), (R * .84, H * 1.36), (R * .5, H * 1.56), (0, H * 1.63)], 1: [(R, H * 1.02), (R * .98, H * 1.09), (R * .74, H * 1.24), (R * .4, H * 1.34), (0, H * 1.38)], 2: [(R, H * .98), (R * .98, H * 1.2), (R * .74, H * 1.62), (R * .36, H * 1.92), (0, H * 2.02)]}[kind]
    a.turned(dome, cap, 0, 0, 0, 32); a.turned([(R * 1.01, H * 1.0), (R * 1.02, H * 1.05), (R * .995, H * 1.1)], shade(cap, .8), 0, 0, 0, 32)
    ts = np.array([p[0] for p in dome][::-1]), np.array([p[1] for p in dome][::-1])
    if spots:
        for t, k, r in ((-.9, .8, .12), (-.35, .5, .15), (.3, .84, .13), (.85, .56, .12), (.1, .2, .11), (-1.25, .5, .09), (1.3, .86, .1), (-.35, .93, .07), (.62, .3, .07), (-.75, .28, .08)):
            q = R * k; yy = float(np.interp(q, *ts)); a.ball(R * r, spots, math.sin(t) * q, yy, math.cos(t) * q, sy=.55, n=12, lit=lit, glow=spots)
    if door:
        r = h * .15; a.door(0, 0, h * .15, h * .13, h * .17, "#8a5a36", "#d9b27a", True).cyl(h * .045, .1, "#ffe9a8", h * .0, H * .56, h * .12, rx=90, lit=True).box(h * .2, h * .03, h * .1, "#c3bcd6", 0, 0, h * .2)
        a.cyl(h * .035, h * .16, "#c9826a", R * .45, H * 1.3, 0, n=10).cyl(h * .05, h * .03, "#fffaf0", R * .45, H * 1.3 + h * .16, 0, n=10)
    a.pop(x, y, z, tilt=tilt)


def mushrooms(s):
    C = ["#ff6b6b", "#b98cff", "#ffab45", "#ff86b5", "#5fb0f5", "#6fd0a0"]
    def far(a):
        q = np.random.default_rng(14)
        for i, x in enumerate(np.linspace(-150, 150, 24)): shroom(a, x + q.uniform(-4, 4), -3, -40 + q.uniform(-6, 6), q.uniform(20, 38), mix(a.pick(C), "#b9c6ec", .55), "#dfe0f0", "#eef0fa", int(q.integers(3)), q.uniform(-6, 6))
        f = lambda x: 8 + 4.6 * math.sin(x / 24 + 1) + 2.4 * math.sin(x / 9); slope(a, f, -154, 154, -14, -2, ["#93cdc0", "#88c3b6", "#9fd8ca"], seed=4)
        for i, x in enumerate(np.linspace(-150, 150, 34)): X = x + q.uniform(-3, 3); shroom(a, X, f(X) - 1.4, -12 + q.uniform(-1, 1), q.uniform(7, 15), mix(a.pick(C), "#b9d6e0", .25), "#f0ecec", "#ffffff", int(q.integers(3)), q.uniform(-8, 8))
        f2 = lambda x: 4.4 + 2.6 * math.sin(x / 17 + 3) + 1.4 * math.sin(x / 6); slope(a, f2, -154, 154, 2, -2, ["#8fd8a8", "#84cd9d", "#9ee4b4"], seed=6); wood(a, f2, -152, 152, 2, 46, 3.6, 6.5, "pine round", ("#5fae96", "#74c2a2", "#8fb0d8"))
        for i, x in enumerate(np.linspace(-148, 148, 40)): X = x + q.uniform(-3, 3); shroom(a, X, f2(X) - 1.6, 5 + q.uniform(-1, 1), q.uniform(2.6, 7), a.pick(C), "#fff3dc", "#fffaf0", int(q.integers(3)), q.uniform(-10, 10), door=i % 6 == 0)
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    base = lambda a, w: (a.grass(-w, .8, .8, "#58b07c"), a.grass(w, .7, .9, "#4fa572"), shroom(a, -w * .7, 0, 1.2, 1.1, "#ffab45"), shroom(a, w * .75, 0, 1.3, .8, "#ff86b5", kind=2))
    s.pic("house", lambda a: (shroom(a, 0, 0, 0, 9, "#ff6b6b", door=True), a.fence(3, -3.4, 2, "#fff3dc", .5, .7), a.fence(3, 3.4, 2, "#fff3dc", .5, .7), base(a, 2.6), [a.flower(1.3 + i * .5, 2.4, .6, "#ffffff") for i in range(4)]), 28)
    s.pic("big1", lambda a: (shroom(a, 0, 0, 0, 10, "#b98cff", kind=1, tilt=3), shroom(a, 3.2, 0, .8, 4.4, "#ff86b5", tilt=-8), base(a, 2.4)), 27)
    s.pic("big2", lambda a: (shroom(a, 0, 0, 0, 7.6, "#ffab45", kind=2, tilt=-4), shroom(a, -2.6, 0, .6, 3.6, "#ff6b6b", tilt=9), base(a, 2)), 28)
    s.pic("cluster", lambda a: (shroom(a, -1.6, 0, 0, 5, "#5fb0f5", tilt=7), shroom(a, .8, 0, .3, 6.4, "#ff6b6b", kind=1, tilt=-3), shroom(a, 2.6, 0, .8, 3.6, "#ffd05c", tilt=-9), base(a, 2.8)), 29)
    def glow(a): [shroom(a, x, 0, z, h, c, "#dff5ee", g, k, t, lit=True) for x, z, h, c, g, k, t in ((-1.2, 0, 3.4, "#54c8b8", "#d8fff4", 0, 8), (.7, .2, 4.4, "#4fb4d8", "#e0fbff", 2, -4), (2, .7, 2.4, "#6fd8a8", "#e8fff0", 0, -10))]; a.grass(-2, .6, .7, "#4fa572").grass(2.8, .7, .6, "#58b07c")
    s.pic("glow", glow, 32)
    def log(a):
        a.cyl(1, 6, "#9a6a44", 0, 1, 0, rz=90, n=16).cyl(.96, .1, "#e9c998", 3.02, 1, 0, rz=90, n=16); [a.ring(.3 + i * .24, .04, "#c99a62", 0, 0, 0) if False else a for i in range(1)]
        for i in range(9): t = a.rnd(-1.2, .9); a.pole((-2.8 + i * .5, 1 + math.sin(t) * 1, math.cos(t) * 1), (-1.4 + i * .5, 1 + math.sin(t) * 1, math.cos(t) * 1), .05, "#7a5034")
        for i in range(5): a.ball(.5, "#6fc07a", -2.4 + i * 1.1, 1.8 + .1 * (i % 2), .3, sy=.5, sx=1.5)
        for i in range(4): a.push(); a.dome(.62 - .08 * i, "#ffc46a", 0, 0, 0, .4).cyl(.6 - .08 * i, .06, "#fff0d0", 0, -.05, 0); a.pop(-1.6 + i * .95, .9 + .24 * (i % 2), .95)
        shroom(a, -2.2, 1.9, 0, 1.6, "#ff6b6b"); shroom(a, 1.6, 1.8, .2, 1.2, "#b98cff", kind=2); a.grass(-3.4, .6, .8, "#58b07c").grass(3.6, .5, .7, "#58b07c").flower(-.4, 1.5, .6, "#ffffff")
    s.pic("log", log, 31, -10)
    def snail(a):
        a.poly([(-1.9, 0), (1.5, 0), (1.9, .5), (1.5, 1.6), (1, 1.6), (.8, .7), (-.6, .7)], .8, "#ffdcae").ball(.46, "#ffdcae", 1.4, 1.7, 0, n=14); [a.pole((1.4 + q * .12, 2, q * .2), (1.6 + q * .1, 2.7, q * .24), .06, "#e0b07a").ball(.15, "#ffffff", 1.6 + q * .1, 2.75, q * .24, n=9).ball(.08, INK, 1.67 + q * .1, 2.77, q * .24 + .1, n=6) for q in (-1, 1)]
        a.cyl(1.2, 1, "#ff8f6b", -.2, 1.5, 0, rx=90, n=26); pts = [(-.2 + math.cos(t) * (1.08 - t * .062), 1.5 + math.sin(t) * (1.08 - t * .062), .52) for t in np.linspace(0, 15, 60)]; a.line(pts, .1, "#c9573e").line([(1.62, 1.55, .36), (1.76, 1.5, .3), (1.84, 1.6, .2)], .035, INK)
    s.pic("snail", snail, 34)
    def fern(a):
        for i in range(9):
            t = (i / 8 - .5) * 2.4; L = 2.6 - abs(t) * .5; pts = [(math.sin(t) * L * u * (.6 + .5 * u), L * (1.15 * u - .55 * abs(t) * u * u) + .05, .1 * i % .5) for u in np.linspace(0, 1, 8)]; c = "#4fae72" if i % 2 else "#63c284"; a.line(pts, .06, shade(c, .8))
            for j in range(1, 8): q = (1 - j / 8.6) * .5; dx, dy = pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]; n = math.hypot(dx, dy); [a.pole(pts[j], (pts[j][0] + e * dy / n * q + dx / n * q * .6, pts[j][1] - e * dx / n * q + dy / n * q * .6, pts[j][2]), .06, c, n=5) for e in (-1, 1)]
    s.pic("fern", fern, 33)
    def pond(a): a.ball(4, "#5fc0d8", 0, 0, 0, sy=.05).ball(4.3, "#5aa87e", 0, -.1, 0, sy=.05); [a.ball(.7, "#6fd08a", x, .22, z, sy=.12).ball(.2, "#ff9fd0", x, .4, z, n=9) for x, z in ((-1.7, .8), (.4, 1.6), (1.9, .4))]; [a.cyl(.05, 1.9, "#4fa572", 3 + i * .3, .1, -.8 + .3 * i, n=6).cyl(.13, .6, "#8a5a36", 3 + i * .3, 1.4 + .2 * i, -.8 + .3 * i, n=8) for i in range(3)]; a.rock(.6, "#a59cc0", -3.7, 0, 1, seed=2).rock(.4, "#b8b0d0", -3, 0, 1.8, seed=4)
    s.pic("pond", pond, 30, 0, 18)
    s.pic("ring", lambda a: ([shroom(a, math.cos(t) * 2.4, 0, math.sin(t) * 1.4, 1 + .5 * (i % 3) / 2, C[i % 6], tilt=-math.cos(t) * 8) for i in range(9) for t in [i / 9 * math.tau + .2]], a.grass(0, .2, .5, "#6fc98f"), a.flower(.7, -.2, .5, "#ffffff")), 33, 0, 12)
    s.pic("pine1", lambda a: a.pine(0, 0, 9, "#4fa08c"), 26).pic("tree1", lambda a: a.tree(0, 0, 7, "#8f9ee8", "#8a6a8a"), 29).pic("tree2", lambda a: a.tree(0, 0, 6.4, "#74cfa6", "#8a6a7a"), 29)


def horse(a, body, mane, sad):
    a.ball(.8, body, 0, 1.9, 0, sx=1.5, sy=.8, sz=.7, n=16).ball(.42, body, .95, 2.4, 0, sy=1.5).ball(.36, body, 1.5, 2.95, 0, sx=1.6, sy=.8, n=12).cone(.12, .32, body, 1.16, 3.15, .14, 6).ball(.06, INK, 1.42, 3.06, .3, n=6)
    for x0, x1, y1 in ((.8, 1.5, 1.2), (.6, .9, .6), (-.8, -1.4, .9), (-.6, -.9, .5)): a.line([(x0, 1.6, .2), (x1, y1, .2), (x1 - .4, y1 - .5, .2)], .14, body).ball(.17, mane, x1 - .4, y1 - .5, .2, n=8)
    for i in range(5): a.ball(.24, mane, .72 + i * .11, 2.1 + i * .27, -.05, n=8)
    a.line([(-1.1, 2.1, 0), (-1.7, 1.9, 0), (-1.8, 1.2, 0)], .17, mane).box(.9, .3, 1.24, sad, 0, 2.36, 0, r=.12).box(.16, 1, 1.26, sad, .1, 1.5, 0).cyl(.09, 5.4, "#ffd23d", .1, .4, 0, n=10)


def fair(s):
    R, B, Y, G_, P, W = "#ff5d6c", "#4a9dff", "#ffc928", "#3fd07f", "#ff8fc0", "#fffaf0"
    def far(a):
        f, f2 = country(a, 5, homes=6, n=(90, 40))
        pts = [(-150, 8, -20), (-128, 26, -20), (-112, 7, -20), (-94, 33, -20), (-78, 9, -20), (-62, 20, -20), (-46, 8, -20), (-30, 14, -20), (-18, 6, -20)]      # an old wooden coaster
        xs = np.linspace(-150, -18, 90); ys = np.interp(xs, [p[0] for p in pts], [p[1] for p in pts]); ys = np.convolve(np.pad(ys, 7, mode="edge"), np.ones(15) / 15, "valid")
        for e in (0, -1.6): a.line([(x, y, -20 + e) for x, y in zip(xs, ys)], .32, "#ff8a4a")
        for i in range(0, 90, 2):
            a.box(.34, ys[i] + 3, .34, W, xs[i], -3, -21)
            if i % 4 == 0 and i < 86: a.pole((xs[i], 0, -21), (xs[i + 4], ys[i + 4] * .9, -21), .14, "#f0e2c8")
            for h in (.33, .66): a.box(3.2, .2, .2, "#f0e2c8", xs[i], ys[i] * h, -21)
        for x, r in ((88, 13), (126, 9)):                                          # more wheels
            y = r + 6; [a.pole((x + q * r * .4, 0, -18), (x, y, -18), .5, W) for q in (-1, 1)]; a.ring(r, .4, B if r > 10 else P, x, y, -17).ring(r * .6, .22, Y, x, y, -17)
            for k in range(12): t = k / 12 * math.tau; a.pole((x, y, -17), (x + math.cos(t) * r, y + math.sin(t) * r, -17), .12, W).box(2, 1.5, 1.6, [R, Y, G_, P][k % 4], x + math.cos(t) * r, y + math.sin(t) * r - 1.8, -17, r=.3)
        for i in range(17):                                                        # tents and stalls
            x = -146 + i * 18; y = f2(x) - 3; c = a.pick([R, B, G_, Y, P])
            for k in range(8): t = math.radians(-90 + k * 22.5 + 11); a.box(1.2, 3.2, .3, c if k % 2 else W, x + math.sin(t) * 3, y, 8 + math.cos(t) * 3, ry=math.degrees(t))
            a.cone(3.7, 3.2, c, x, y + 3.2, 8, 16).cone(3.72, 1.1, W, x, y + 3.18, 8, 16).ball(.4, Y, x, y + 6.5, 8).poly([(0, 0), (1.6, -.5), (0, -1)][::-1], .1, a.pick([R, Y]), x, y + 8, 8)
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    def bulbs(a, pts, c=("#fff0a0", "#ffc2e0")): [a.ball(.2, c[i % 2], *p, lit=True, glow=c[i % 2], n=8) for i, p in enumerate(pts)]
    def wheel(a):
        r = 13
        for z in (-1, 1):
            a.ring(r, .3, R, 0, 0, z, n=64).ring(r * .93, .14, W, 0, 0, z, n=64).ring(r * .5, .2, Y, 0, 0, z, n=48)
            for i in range(12): t = i / 12 * math.tau; a.pole((0, 0, z), (math.cos(t) * r, math.sin(t) * r, z), .15, W); t2 = t + math.tau / 24; a.pole((math.cos(t) * r * .5, math.sin(t) * r * .5, z), (math.cos(t2) * r, math.sin(t2) * r, z), .08, "#ffd9e6").pole((math.cos(t + math.tau / 12) * r * .5, math.sin(t + math.tau / 12) * r * .5, z), (math.cos(t2) * r, math.sin(t2) * r, z), .08, "#ffd9e6")
        a.cyl(1.7, 3, Y, 0, 0, 0, rx=90, n=30).cyl(1.1, 3.2, R, 0, 0, 0, rx=90, n=30); a.poly([(math.sin(i * math.pi / 5) * (.9 if i % 2 == 0 else .4), math.cos(i * math.pi / 5) * (.9 if i % 2 == 0 else .4)) for i in range(10)][::-1], .2, W, 0, 0, 1.7)
        bulbs(a, [(math.cos(t) * r * .965, math.sin(t) * r * .965, 1.3) for t in np.linspace(0, math.tau, 49)[:-1]]); bulbs(a, [(math.cos(t) * r * .5, math.sin(t) * r * .5, 1.3) for t in np.linspace(0, math.tau, 25)[:-1]])
    s.pic("wheel", wheel, 24, 0, 0)
    def legs(a):
        for z in (-2, 2): [a.pole((q * 6.4, 0, z), (0, 16, z * .8), .5, W) for q in (-1, 1)]; [a.box(12.8 - y * .8, .34, .34, "#ffd9e6", 0, y, z * .95) for y in (3.4, 8)]
        a.box(16, .9, 6, P, 0, 0, 0, r=.1).box(16.3, .3, 6.3, Y, 0, .9, 0); [a.box(1, .92, .1, W, -7.4 + i * 2, 0, 3.02) for i in range(8)]; a.box(2.4, 3, 2, B, 6.4, 1.2, 1.6).gable(2.4, 1.1, 2, Y, 6.4, 4.2, 1.6).box(1.3, 1, .1, "#cfeaff", 6.4, 2.3, 2.62, lit=True); [a.box(.12, 1.1, .12, W, -7.6 + i * 1.1, 1.2, 2.9) for i in range(11)]; a.box(12, .12, .12, W, -1.8, 2.2, 2.9)
    s.pic("legs", legs, 24, 0, 4)
    for i, c in enumerate((R, Y, G_, B, P)): s.pic(f"cabin{i + 1}", lambda a, c=c: (a.box(2.6, 1.3, 2, c, 0, -2.6, 0, r=.3), a.box(2.64, .24, 2.04, W, 0, -1.9, 0), [a.cyl(.07, 1.5, W, x, -1.6, .8, n=6) for x in (-1.1, 1.1)], a.turned([(1.6, 0), (1.3, .5), (.4, .9), (0, 1)], c, 0, -.5, 0, 16), a.turned([(1.62, -.02), (1.56, .14)], W, 0, -.5, 0, 16), a.box(1.6, .5, .3, "#8a5a7a", 0, -1.3, -.5)), 27, 0, 4)
    def carousel(a):
        a.cyl(6.6, .5, P, 0, 0, 0, n=40).cyl(6.3, .5, W, 0, .4, 0, n=40); [a.box(.8, .5, .1, Y if i % 2 else R, math.sin(t) * 6.6, 0, math.cos(t) * 6.6, ry=math.degrees(t)) for i, t in enumerate(np.linspace(-1.5, 1.5, 17))]
        a.cyl(1.5, 5.6, "#ffe3a0", 0, .8, 0, n=20); [a.box(.7, 3.6, .1, "#cfeaff" if i % 2 else P, math.sin(t) * 1.5, 1.6, math.cos(t) * 1.5, ry=math.degrees(t)) for i, t in enumerate(np.linspace(-1.2, 1.2, 5))]
    s.pic("carousel", carousel, 29, 0, 8)
    def roof(a):
        n = 20
        for i in range(n):
            t0, t1 = i / n * math.tau, (i + 1) / n * math.tau; c = R if i % 2 else W; q = lambda t, r, y: (math.sin(t) * r, y, math.cos(t) * r)
            mesh(a, [q(t0, 7, 0), q(t1, 7, 0), q(t1, 3.4, 2.2), q(t0, 3.4, 2.2), (0, 3.9, 0)], [(0, 1, 2), (0, 2, 3), (3, 2, 4)], c, 30)
            tm = (t0 + t1) / 2; mesh(a, [q(t0, 7.02, .02), q(t1, 7.02, .02), q(t1, 7.02, -.7), q(tm, 7.02, -1.25), q(t0, 7.02, -.7)], [(1, 0, 4), (1, 4, 2), (2, 4, 3)], Y if i % 2 else P, 30)
        a.ball(.5, Y, 0, 4.2, 0).flag(0, 4.3, 0, R, 1.8, 1.5); bulbs(a, [(math.sin(t) * 7.1, .06, math.cos(t) * 7.1) for t in np.linspace(-1.55, 1.55, 25)])
    s.pic("roof", roof, 29, 0, 6)
    for i, (b, m, sd) in enumerate((("#ffffff", "#ffc06a", R), ("#8ec4f7", "#ffffff", Y), ("#ffc9dd", "#b98cff", B), ("#d9a066", "#7a4a2a", G_))): s.pic(f"horse{i + 1}", lambda a, b=b, m=m, sd=sd: horse(a, b, m, sd), 30, 0, 2)
    def slide(a):                                                                  # a helter-skelter
        for i in range(7): a.cyl(2.9 - i * .24, 1.5, R if i % 2 == 0 else W, 0, .4 + i * 1.5, 0, top=2.9 - (i + 1) * .24, n=28)
        a.cyl(3.4, .5, B, 0, 0, 0, n=28); pts = [(math.sin(t) * (3.35 - .23 * h / 1.5), .5 + h, math.cos(t) * (3.35 - .23 * h / 1.5)) for u in np.linspace(0, 1, 70) for t, h in [(u * math.tau * 2.6 + .5, u * 9.4)]]
        a.line(pts, .34, Y, n=8).line([(x * 1.09, y + .34, z * 1.09) for x, y, z in pts], .13, "#e89a1c", n=6); [a.box(.7, 1, .3, "#5d5a86", .3 * (-1) ** i, 2.4 + i * 2.6, 2.75 - i * .4, lit=True) for i in range(3)]
        a.cyl(1.9, .3, Y, 0, 10.9, 0, n=24); [a.cyl(.1, 1.6, W, math.sin(t) * 1.5, 11, math.cos(t) * 1.5, n=6) for t in np.linspace(0, math.tau, 9)[:-1]]
        a.turned([(2.2, 0), (1.9, .5), (.6, 2), (0, 2.8)], B, 0, 12.5, 0, 24).flag(0, 15.1, 0, Y, 1.6, 1.4).box(2.2, 2.2, .3, Y, 0, 0, 3.4).box(1.4, 1.8, .4, "#5d5a86", 0, 0, 3.4); bulbs(a, [(math.sin(t) * 2.2, 12.5, math.cos(t) * 2.2) for t in np.linspace(-1.5, 1.5, 11)])
    s.pic("slide", slide, 27, 0, 4)
    def top(c, sign):
        def fn(a):                                                                 # a big top
            n = 18; q = lambda t, r, y: (math.sin(t) * r, y, math.cos(t) * r)
            for i in range(n):
                t0, t1 = i / n * math.tau, (i + 1) / n * math.tau; k = c if i % 2 else W
                mesh(a, [q(t0, 5, 0), q(t1, 5, 0), q(t1, 5, 3.2), q(t0, 5, 3.2)], [(0, 1, 2), (0, 2, 3)], k, 30); mesh(a, [q(t0, 5.5, 3), q(t1, 5.5, 3), q(t1, 2.6, 5.4), q(t0, 2.6, 5.4), q(t1, .5, 8), q(t0, .5, 8)], [(0, 1, 2), (0, 2, 3), (3, 2, 4), (3, 4, 5)], k, 30)
                tm = (t0 + t1) / 2; mesh(a, [q(t0, 5.52, 3.05), q(t1, 5.52, 3.05), q(t1, 5.52, 2.6), q(tm, 5.52, 2.2), q(t0, 5.52, 2.6)], [(1, 0, 4), (1, 4, 2), (2, 4, 3)], Y, 30)
            a.poly([(-1.3, 0), (1.3, 0), (0, 3)], .3, "#5d4a6a", 0, 0, 4.9).poly([(-1.3, 0), (-.5, 0), (0, 3)], .4, shade(c, .8), 0, 0, 5).poly([(1.3, 0), (0, 3), (.5, 0)], .4, shade(c, .8), 0, 0, 5)
            a.flag(0, 7.8, 0, Y, 2, 1.7).ball(.4, Y, 0, 8.1, 0); [a.pole((q_ * 5.4, 3, 1), (q_ * 7.4, 0, 2), .05, "#a0713e").cyl(.1, .5, "#a0713e", q_ * 7.4, 0, 2, n=6) for q_ in (-1, 1)]
            bulbs(a, [(math.sin(t) * 5.6, 3.1, math.cos(t) * 5.6) for t in np.linspace(-1.5, 1.5, 17)])
        return fn
    s.pic("top1", top(B, ""), 26, 0, 5).pic("top2", top(G_, ""), 26, 0, 5)
    def swings(a):                                                                 # chair-o-planes
        a.cyl(2, .6, P, 0, 0, 0).cyl(.6, 8, W, 0, .5, 0, n=16); [a.cyl(.62, .5, R, 0, 1 + i * 1.3, 0, n=16) for i in range(6)]; a.turned([(0, 7.4), (4.4, 8), (4.6, 8.6), (3.8, 9), (1.6, 10), (0, 11)], Y, n=30).turned([(4.65, 8.1), (4.65, 8.6)], R, n=30).ball(.4, R, 0, 11.2, 0)
        for i in range(14): t = i / 14 * math.tau; x, z = math.sin(t), math.cos(t); a.pole((x * 4.3, 8, z * 4.3), (x * 5.9, 3.4, z * 5.9), .04, "#8a93ad", n=4).box(.8, .16, .7, [R, B, G_][i % 3], x * 5.9, 3.2, z * 5.9).box(.8, .8, .14, [R, B, G_][i % 3], x * 5.9, 3.3, z * 5.9 - .3)
        bulbs(a, [(math.sin(t) * 4.7, 8.3, math.cos(t) * 4.7) for t in np.linspace(-1.5, 1.5, 15)])
    s.pic("swings", swings, 27, 0, 5)
    def stall(c, kind):
        def fn(a):
            a.box(4.2, 1.2, 2, W, 0, 0, 0); [a.box(.4, 1.22, 2.02, c, -1.9 + i * .84, 0, 0) for i in range(5)]; a.box(4.5, .16, 2.4, Y, 0, 1.2, 0)
            [a.box(.18, 2.6, .18, W, x, 1.2, z) for x in (-1.95, 1.95) for z in (-.8, .8)]; a.box(4, 2.4, .1, shade(c, 1.6), 0, 1.3, -.85).awning(4.8, 2.4, c, W, 0, 4, -.9, 8).box(4.6, .9, .2, Y, 0, 4.1, -.2, r=.1); bulbs(a, [(-2 + i * .5, 4.55, .0) for i in range(9)])
            if kind == 0:                                                          # popcorn
                a.box(1.5, 1.3, 1, "#ffe9b8", -.9, 1.4, .2).box(1.7, .2, 1.2, R, -.9, 2.7, .2); [a.ball(.17, "#fff3c4" if i % 2 else "#ffffff", -1.5 + a.rnd(0, 1.2), 1.6 + a.rnd(0, .8), .7, n=7) for i in range(22)]; [a.cyl(.22, .5, R, .5 + i * .55, 1.36, .5, top=.3, n=10).ball(.3, "#fff3c4", .5 + i * .55, 1.95, .5, sy=.7, n=9) for i in range(3)]
            elif kind == 1: [a.cone(.12, .8, "#ffffff", -1.5 + i * .75, 1.3, .5, 8).ball(.42, [P, "#a8d8ff"][i % 2], -1.5 + i * .75, 2.3, .5, n=12).ball(.3, [P, "#a8d8ff"][i % 2], -1.3 + i * .75, 2.6, .5, n=10) for i in range(5)]    # candyfloss
            else: [a.ball(.42, "#ffd23d", -1.5 + i, 1.7, .5, sx=1.2, sy=.8, n=12).ball(.26, "#ffd23d", -1.2 + i, 2.1, .5, n=10).cone(.1, .24, "#ff8a2a", -.95 + i, 1.98, .5, 6) for i in range(4)]; [a.box(.7, .8, .5, [R, B, P][i], -1.2 + i * 1.2, 2.6, -.6, r=.2) for i in range(3)]          # hook a duck
        return fn
    s.pic("stall1", stall(R, 0), 32, -12).pic("stall2", stall(P, 1), 32, 12).pic("stall3", stall(B, 2), 32, -12)
    def booth(a):
        a.cyl(1.5, .3, Y, 0, 0, 0, n=8).cyl(1.35, 3, R, 0, .3, 0, n=8); [a.box(.2, 3, .2, W, math.sin(t) * 1.36, .3, math.cos(t) * 1.36, ry=math.degrees(t)) for t in np.linspace(0, math.tau, 9)[:-1] + math.pi / 8]; a.box(1, 1.1, .2, "#5d4a6a", 0, 1.7, 1.24, lit=True).box(1.4, .16, .7, W, 0, 1.5, 1.4).turned([(1.8, 0), (1.5, .6), (.5, 1.3), (0, 1.9)], B, 0, 3.3, 0, 8).ball(.24, Y, 0, 5.2, 0).box(1.9, .6, .16, Y, 0, 3, 1.5, r=.08); bulbs(a, [(-.8 + i * .4, 3.3, 1.62) for i in range(5)])
    s.pic("booth", booth, 33)
    s.pic("strong", lambda a: (a.box(2.4, .5, 1.6, B, 0, 0, 0), a.box(1.1, 8, .4, W, 0, .5, -.3), [a.box(1.14, .5, .44, c, 0, 1 + i * 1.2, -.3) for i, c in enumerate((G_, G_, Y, Y, R, R))], a.cyl(1, .4, Y, 0, 8.8, -.3, rx=90, n=20), a.cyl(.7, .46, R, 0, 8.8, -.3, rx=90, n=20), a.cyl(.4, .3, R, .2, .5, .5), a.push(), a.cyl(.09, 1.6, "#a0713e", 0, 0, 0, n=6), a.cyl(.34, .9, R, 0, 1.6, 0, rz=90), a.pop(1.4, .1, .9, tilt=-24), bulbs(a, [(q * .7, 1 + i * .9, 0) for i in range(8) for q in (-1, 1)])), 30)
    s.pic("balloons", lambda a: ([a.pole((0, .9, 0), (x, y - .5, z), .025, "#8a7a9a", n=4).ball(.55, c, x, y, z, sy=1.15, n=14).cone(.12, .2, c, x, y - .78, z, 6) for x, y, z, c in ((-1, 3.9, 0, R), (0, 4.6, -.2, B), (1, 4, 0, Y), (-.5, 3.4, .4, G_), (.6, 3.3, .5, P), (-.1, 4, .5, "#b98cff"), (1.5, 3.2, .1, W))], a.box(1.2, .9, .8, P, 0, .3, 0, r=.06), a.wheel(.3, "#5a5470", -.4, .3, .45, .12), a.wheel(.3, "#5a5470", .4, .3, .45, .12), a.pole((.6, 1, 0), (1.2, 1.5, 0), .06, "#5a5470")), 32)
    def bunting(a):
        for x in (-4.5, 4.5): a.cyl(.1, 4.2, W, x, 0, 0, n=8).ball(.24, Y, x, 4.3, 0); [a.cyl(.11, .4, R, x, .5 + k * 1, 0, n=8) for k in range(4)]
        P_ = lambda u: (-4.5 + 9 * u, 4.1 - 4 * u * (1 - u) * 1.1, 0); a.line([P_(u) for u in np.linspace(0, 1, 13)], .04, "#8a7a9a")
        for j in range(12): x, y, z = P_((j + .5) / 12); a.poly([(-.32, 0), (0, -.72), (.32, 0)], .06, [R, Y, B, G_, "#b98cff"][j % 5], x, y, .05)
        bulbs(a, [(P_(j / 12)[0], P_(j / 12)[1] - .1, .1) for j in range(1, 12)])
    s.pic("bunting", bunting, 30)
    for i, c in enumerate((R, Y, B)): s.pic(f"car{i + 1}", lambda a, c=c, i=i: (a.box(3, 1, 2, c, 0, .4, 0, r=.3), a.box(1, .9, 1.7, "#5d4a6a", -.5, 1.2, 0, r=.2), a.box(1, .9, 1.7, "#5d4a6a", .8, 1.1, 0, r=.2), a.box(2.6, .2, 2.05, W, 0, .8, 0), a.poly([(0, 0), (1.1, .3), (.9, 1), (0, 1)], 1.8, Y, 1.3, .4, 0) if i == 0 else a, [a.wheel(.35, "#5a5470", x, .35, .9, .2) for x in (-.9, .9)]), 26)


def scrapyard(s):
    C = ["#c9ced9", "#ff8f6b", "#7fb2e8", "#ffc928", "#a59cb5", "#c98a5a", "#7fcf9f"]
    def tyre(a, x, y, z, r=.7, flat=True): return a.push().ring(r * .72, r * .3, "#4a4660", 0, 0, 0, flat=flat, n=18).cyl(r * .42, r * .3, "#c9ced9", 0, -r * .15, 0, n=10) and a.pop(x, y, z)
    def wreck(a, x, y, z, c, turn=0, tilt=0, squash=1):
        a.push(); a.box(3.8, .9 * squash, 1.8, c, 0, .4, 0, r=.2).box(2, .8 * squash, 1.5, c, -.2, 1.2 * squash, 0, r=.25).box(1.7, .5 * squash, 1.54, "#5d5a7a", -.2, 1.35 * squash, 0).box(.2, .3, .4, "#fff0a8", 1.86, .7, .5).box(.8, .5, .1, shade(c, .75), .9, .5, .92, rz=8).box(3.9, .2, 1.4, "#b9c0cf", 0, .36, 0); [a.wheel(.42, "#4a4660", q * 1.2, .42, .8, .3) for q in (-1, 1)]; a.pop(x, y, z, turn, tilt=tilt)
    def junk(a, R, n, seed):
        q = np.random.default_rng(seed); a.dome(1, "#8f8aa0", 0, 0, 0) if False else None
        a.rock(R * 1.02, "#928ca4", 0, -R * .52, 0, 1.15, .62, .7, seed, sub=2)
        for i in range(n):
            t = q.uniform(-1.45, 1.45); e = q.uniform(0, 1.35); x, y, z = R * 1.12 * math.sin(t) * math.cos(e), R * .7 * math.sin(e) + .1, R * .72 * math.cos(t) * math.cos(e); c = C[i % 7]; k = i % 9; tl, tn = q.uniform(-60, 60), q.uniform(-50, 50); a.push()
            if k in (0, 5): a.ring(.6, .24, "#4a4660", 0, 0, 0, n=18).cyl(.34, .2, "#c9ced9", 0, 0, 0, rx=90, n=10)
            elif k == 1: a.cyl(.26, 2.4, c, 0, 0, 0, rz=90, n=12).cyl(.18, 2.44, "#5a5470", 0, 0, 0, rz=90, n=10)
            elif k == 2: a.box(1.3, 1.5, 1.1, "#ffffff", 0, -.7, 0, r=.08).cyl(.42, .1, "#7fb2e8", 0, .05, .56, rx=90).cyl(.46, .06, "#8a93ad", 0, .05, .55, rx=90).box(1.1, .16, .06, "#8a93ad", 0, .56, .56)     # a washing machine
            elif k == 3: a.box(2.6, .2, .7, c, 0, 0, 0).box(.2, .6, .7, shade(c, .8), 0, -.2, 0)
            elif k == 4: a.gear(.75, 9, .3, c)
            elif k == 6: a.box(1.2, 1, .9, c, 0, -.5, 0, r=.06).box(.8, .6, .06, "#4a4660", -.1, -.2, .46).cyl(.08, .1, "#ffd23d", .46, .1, .46, rx=90)      # an old telly
            elif k == 7: a.turned([(0, 0), (.3, 0), (.42, .3), (.42, .8), (.3, 1.1), (0, 1.1)], c)
            else: a.box(.16, 2.6, .16, c, 0, -1.3, 0).box(.9, .16, .2, c, 0, 1.2, 0)
            a.pop(x, y, z, tn, tilt=tl)
    def far(a):
        q = np.random.default_rng(9)
        for i, x in enumerate(np.linspace(-150, 150, 10)): peak(a, x + q.uniform(-8, 8), -46, q.uniform(26, 38), q.uniform(16, 28), "#d9c3a4", "", 2, i + 140, rough=.24, shades=(1, .93, 1.1))
        for i, x in enumerate(np.linspace(-146, 146, 15)):                        # works
            h = q.uniform(8, 18); w = q.uniform(11, 17); c = a.pick(["#c3a9a0", "#b9b0c4", "#cdb89a", "#a9b4cf"]); a.box(w, h + 3, 9, c, x, -3, -24)
            if i % 3 == 0: [a.poly([(0, 0), (w / 4, 0), (0, 3)], 9, shade(c, 1.4), x - w / 2 + k * w / 4, h, -24) for k in range(4)]
            else: a.box(w + .6, .8, 9.6, shade(c, .8), x, h, -24)
            a.windows(x - w / 2, x + w / 2, 1, h - 1, -19.4, int(w / 2.4), max(1, int(h / 4)), 1.2, 1.4, .5, bars=False, frame=shade(c, .8), glass="#e6edf5")
            if i % 2: H = q.uniform(22, 36); a.cyl(1.7, H, "#d98a74", x + 3, 0, -29, top=1.2, n=14); [a.cyl(1.7 - .5 * t, 1.6, W_, x + 3, H * t, -29, n=14) for t in (.72, .9) for W_ in ["#fff3e2"]]
        for x in (-110, -30, 44, 124):                                             # cranes
            a.box(1.4, 26, 1.4, "#ffc02e", x, 0, -12); [a.pole((x - .7, k * 2.6, -11.2), (x + .7, k * 2.6 + 2.6, -11.2), .16, "#e0962a") for k in range(10)]; a.box(26, 1.1, 1.1, "#ffc02e", x + 7, 26, -12).box(3, 2.4, 2, "#ff8a3c", x, 24, -12).box(3, 2.2, 1.8, "#8a7a8a", x - 5, 24.6, -12).box(.16, 9, .16, "#5a5470", x + 16, 17, -12).cyl(1.6, .8, "#ff4d5e", x + 16, 16, -12)
        for i in range(26): x = -148 + i * 12; r = q.uniform(5, 8.5); a.push(); junk(a, r, 26, 200 + i); a.pop(x, -2.4, 0, scale=(1.1, .8, .6))
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    s.pic("heap1", lambda a: (junk(a, 5, 60, 3), wreck(a, -1, 2.7, 1.4, "#ff6b5d", 14, 12), wreck(a, 2.6, .3, 3, "#7fcf9f", -8, -4)), 28, 0, 6)
    s.pic("heap2", lambda a: (junk(a, 5.6, 70, 8), wreck(a, 1.6, 3.2, 1, "#4a9dff", -16, -10), wreck(a, -3.4, .2, 3.2, "#ffc928", 10, 3)), 28, 0, 6)
    s.pic("heap3", lambda a: junk(a, 3.4, 40, 21), 30, 0, 6)
    s.pic("stack", lambda a: ([wreck(a, .15 * (-1) ** i, i * 1.42, 0, c, 4 * (-1) ** i, 0, .84) for i, c in enumerate(("#ff6b5d", "#7fb2e8", "#ffc928", "#b98cff"))], tyre(a, 3, .24, .6, .8), tyre(a, 3, .68, .6, .8)), 31, -14)
    s.pic("tyres", lambda a: ([tyre(a, x, .24 + k * .44, z, .85) for x, z, n in ((-1.6, 0, 5), (.2, .2, 3), (1.9, 0, 4)) for k in range(n)], a.push(), a.ring(.62, .26, "#4a4660", 0, 0, 0, n=20), a.cyl(.36, .2, "#ffc928", 0, 0, 0, rx=90, n=10), a.pop(3.4, .85, .6), a.grass(-2.8, .6, .7, "#a8b45a")), 33)
    def crane(a):
        a.box(6.6, 1.2, 3.8, "#4a4660", 0, 0, 0, r=.5); [a.cyl(.44, 3.9, "#8a93ad", -2.6 + i * 1.04, .62, 0, rx=90, n=12) for i in range(6)]; a.cyl(1.4, .4, "#8a93ad", 0, 1.2, 0)
        a.box(5.4, 2.6, 3.2, "#ffc02e", -.8, 1.6, 0, r=.2).box(2, 2.4, 1.6, "#ffd95c", 1.4, 2.6, .9, r=.15).box(1.4, 1.3, .1, "#cfeaff", 1.4, 3.3, 1.72, lit=True).box(5.5, .4, 3.24, "#3a3a52", -.8, 2, 0); [a.box(.5, .42, .1, "#ffc02e", -3 + i * .9, 2, 1.66) for i in range(5)]
        a.cyl(.24, 1.4, "#5a5470", -2.6, 4.1, -.6).box(1.3, 1.6, 3.3, "#8a7a8a", -3.6, 1.9, 0, r=.15)
        A, B_ = np.array([1.6, 3.4]), np.array([12.6, 15.4]); d = (B_ - A) / np.linalg.norm(B_ - A); n_ = np.array([-d[1], d[0]]) * .55
        for q in (-1, 1): a.pole((*(A + n_ * q), 0), (*(B_ + n_ * q * .4), 0), .17, "#ff9d2e")
        for i in range(14): u, v = i / 14, (i + 1) / 14; P1, P2 = A + (B_ - A) * u + n_ * (1 - .6 * u) * (-1) ** i, A + (B_ - A) * v - n_ * (1 - .6 * v) * (-1) ** i; a.pole((*P1, 0), (*P2, 0), .09, "#ffc27a")
        a.pole((-2.4, 4.2, 0), (-1.6, 9.4, 0), .16, "#ff9d2e").pole((-1.6, 9.4, 0), (*B_, 0), .05, "#4a4660").pole((-1.6, 9.4, 0), (-3.4, 4, 0), .06, "#4a4660").cyl(.6, .5, "#4a4660", *B_, 0, rx=90)
    s.pic("crane", crane, 27)
    def magnet(a, load=True):                                                      # hanging from its cable: the origin is at the top
        a.pole((0, 0, 0), (0, -5.4, 0), .07, "#4a4660", n=6).cyl(.4, .4, "#ffc928", 0, -5.7, 0, rx=90).pole((0, -5.6, 0), (-1, -6.7, 0), .06, "#4a4660").pole((0, -5.6, 0), (1, -6.7, 0), .06, "#4a4660")
        a.cyl(1.8, .8, "#ff4d5e", 0, -7.4, 0, n=30).cyl(1.86, .24, "#e8ebf3", 0, -7.6, 0, n=30).cyl(.7, .4, "#c93a4a", 0, -6.7, 0)
        for x, y, t, k in ((-1.2, -8.1, 20, 0), (.1, -8.3, -10, 1), (1.2, -8.1, 40, 2), (-.5, -8.7, 70, 3), (.8, -8.9, -50, 0)): a.push(); (a.gear(.5, 8, .24, "#ffc928") if k == 0 else a.box(1.3, .3, .5, "#7fb2e8", 0, -.1, 0) if k == 1 else a.cyl(.2, 1.4, "#c98a5a", 0, 0, 0, rz=90) if k == 2 else a.box(.16, 1.4, .16, "#c9ced9", 0, -.7, 0).box(.6, .2, .2, "#c9ced9", 0, .6, 0)); a.pop(x, y, .3, 0, tilt=t)
    s.pic("magnet", magnet, 28)
    def horseshoe(a):                                                              # the old sign: a giant magnet
        a.box(5.4, .7, 2, "#8a93ad", 0, 0, 0, r=.1); pts = [(math.cos(t) * 2.2, 5.2 + math.sin(t) * 2.2, 0) for t in np.linspace(0, math.pi, 17)]
        a.line([(2.2, 2.4, 0)] + pts[:9], .74, "#4a7dff", n=14).line(pts[8:] + [(-2.2, 2.4, 0)], .74, "#ff4d5e", n=14); [a.cyl(.78, 1.7, "#eef0f6", q * 2.2, .7, 0, n=16) for q in (-1, 1)]; [a.line([(q * 3.6, 1.2, 0), (q * 4.2, 1.7, 0), (q * 3.8, 2, 0), (q * 4.6, 2.7, 0)], .09, "#ffd23d", lit=True) for q in (-1, 1)]; a.grass(-3, .8, .7, "#a8b45a")
    s.pic("horseshoe", horseshoe, 30, -8)
    def bales(a):
        for x, y, c in ((-1.7, 0, C[1]), (0, 0, C[2]), (1.7, 0, C[3]), (-.85, 1.6, C[6]), (.9, 1.6, C[5]), (0, 3.2, C[4])):
            a.box(1.6, 1.55, 1.5, c, x, y, 0, r=.08); [a.box(a.rnd(.4, 1), a.rnd(.14, .3), .08, shade(a.pick(C), a.rnd(.8, 1.1)), x + a.rnd(-.35, .35), y + a.rnd(.1, 1.2), .76, rz=a.rnd(-40, 40)) for _ in range(7)]; [a.box(1.64, .07, 1.54, "#4a4660", x, y + h, 0) for h in (.4, 1.05)]
    s.pic("bales", bales, 32, -14)
    def bus(a):
        a.push(); a.box(8, 2.9, 2.4, "#ffb52e", 0, .7, 0, r=.3).box(8.1, .3, 2.44, "#5a5470", 0, 1.5, 0); [a.box(1, 1, .1, "#5d6a8a" if i % 3 else "#cfeaff", -3.2 + i * 1.25, 2.1, 1.2, r=.05) for i in range(6)]; a.box(.3, .3, 2.2, "#fff0a8", 4, 1, 0); [a.wheel(.6, "#4a4660", x, .6, 1.1, .3) for x in (-2.6, 2.6)]; a.box(1.4, .8, .06, "#c98a5a", -1, .8, 1.22, rz=5).box(1.2, .6, .06, "#c98a5a", 2.2, 2.4, 1.24, rz=-12); a.pop(0, -.2, 0, tilt=-4)
        a.grass(-4.6, 1, .9, "#a8b45a").grass(1, 1.4, .7, "#b9c468").grass(4.4, 1, .8, "#a8b45a").bush(-2.4, 1.8, .6, "#9ab552"); tyre(a, 5.4, .24, .8, .7)
    s.pic("bus", bus, 30, -10)
    def fence(a):
        for i in range(9): h = 2 + .3 * math.sin(i * 2.4); c = a.pick(["#c98a5a", "#b9b3c4", "#d9a066", "#9fb0c4", "#c9785a"]); a.box(1.04, h, .1, c, -4.2 + i * 1.05, 0, .04 * (i % 2), rz=a.rnd(-2.4, 2.4)); [a.box(.08, h * .98, .06, shade(c, .8), -4.6 + i * 1.05 + k * .26, 0, .1 + .04 * (i % 2)) for k in range(4)]
        a.box(9.6, .2, .16, "#8a6a4a", 0, .5, -.1).box(9.6, .2, .16, "#8a6a4a", 0, 1.5, -.1).grass(-3, .3, .6, "#a8b45a").grass(2.6, .3, .7, "#b9c468")
    s.pic("fence", fence, 30)
    def robot(a):                                                                  # what somebody made of it all
        a.box(1.8, 1.8, 1.2, "#7fb2e8", 0, 1.7, 0, r=.1).cyl(.5, .1, "#fffaf0", 0, 2.7, .62, rx=90).pole((0, 2.7, .7), (.3, 2.95, .7), .04, "#ff4d5e").box(1.3, 1.1, 1, "#c9ced9", 0, 3.8, 0, r=.12); [a.cyl(.24, .12, "#fff0a8", q * .32, 4.45, .54, rx=90, lit=True).cyl(.1, .16, INK, q * .32, 4.45, .56, rx=90) for q in (-1, 1)]; a.box(.7, .14, .06, "#5a5470", 0, 4, .52).cyl(.2, .3, "#5a5470", 0, 3.5, 0).pole((0, 4.9, 0), (0, 5.5, 0), .04, "#5a5470").ball(.15, "#ff4d5e", 0, 5.6, 0, lit=True, glow="#ff8f8f")
        [a.box(.5, 1.5, .6, "#ff8f6b", q * .5, .3, 0).box(.8, .4, 1.1, "#5a5470", q * .5, 0, .1, r=.1) for q in (-1, 1)]; a.line([(.9, 3.2, 0), (1.7, 3.5, .1), (2, 4.4, .1)], .15, "#8a93ad").gear(.4, 7, .24, "#ffc928", 2, 4.7, .1).line([(-.9, 3.2, 0), (-1.7, 2.6, .1), (-1.7, 1.8, .1)], .15, "#8a93ad").ring(.24, .1, "#ff4d5e", -1.7, 1.5, .1)
    s.pic("robot", robot, 33, -10)
    s.pic("drums", lambda a: ([a.cyl(.62, 1.8, c, x, y, z, n=18) and [a.cyl(.65, .1, shade(c, .8), x, y + h, z, n=18) for h in (.5, 1.2)] for x, y, z, c in ((-1.4, 0, 0, "#4a9dff"), (0, 0, 0, "#ff5d6c"), (1.4, 0, 0, "#3fb87f"), (-.7, 1.8, -.1, "#ffc928"))], a.push(), a.cyl(.62, 1.8, "#ff9d2e", 0, 0, 0, n=18), a.pop(3.4, .62, .5, tilt=90), a.ball(.9, "#7fd08a", 4.8, .04, .8, sy=.05)), 33)
    s.pic("shack", lambda a: (a.box(4.6, 2.8, 3.4, "#d9a066"), [a.box(.08, 2.8, 3.44, "#a0713e", -2.3 + i * .46, 0, 0) for i in range(11)], a.box(5.4, .24, 4.2, "#8a93ad", 0, 2.9, 0, rz=5), a.door(-1.1, 0, 1.74, 1.2, 2.1, "#5a9a78"), a.window(1, 1, 1.74, 1.3, 1.1), a.box(3.4, 1, .16, "#ff5d6c", 0, 3.4, 1.8, r=.06), a.box(3.1, .12, .2, "#fffaf0", 0, 3.6, 1.82), a.box(2.6, .12, .2, "#fffaf0", 0, 3.9, 1.82), a.lamp(3.3, 1.6, 4), tyre(a, -3, .24, 1.6, .7), tyre(a, -3, .6, 1.6, .7)), 30, -16)


def factory(s):
    def far(a):
        q = np.random.default_rng(39)
        for i, x in enumerate(np.linspace(-150, 150, 9)): peak(a, x + q.uniform(-8, 8), -60, q.uniform(26, 38), q.uniform(20, 34), "#b9c6de", "#ffffff", .8, i + 160, rough=.24)
        for x in (-128, -104, 52, 78):                                             # cooling towers
            a.turned([(8.4, 0), (6.6, 8), (5.6, 16), (6, 23), (6.6, 26)], "#e3e6f0", x, -3, -40, 34).turned([(6.4, 23.2), (6.62, 25.2)], "#ff8f7a", x, -3, -40, 34).turned([(5.7, 14.8), (5.65, 16.8)], "#ff8f7a", x, -3, -40, 34); [a.box(.5, 4, .5, "#aab2c8", x + math.sin(t) * 8, -3, -40 + math.cos(t) * 8) for t in np.linspace(-1.3, 1.3, 9)]
        for x in (-66, 6):                                                         # blast furnaces with their stoves
            a.turned([(5, 0), (5.6, 5), (4.4, 12), (2.6, 18), (2.6, 21)], "#c98a74", x, -2, -24, 24); [a.cyl(5.8 - i * .8, .5, "#5a5470", x, 3 + i * 5, -24, n=24) for i in range(4)]; a.pole((x, 20, -24), (x - 5, 25, -24), .9, "#8a93ad").pole((x - 5, 25, -24), (x - 12, 6, -24), .9, "#8a93ad").pole((x + 18, 0, -22), (x + 2, 21, -22), .8, "#ffb04a"); [a.pole((x + 18 - k * 2, k * 2.6, -21.6), (x + 18 - k * 2, -2, -21.6), .2, "#8a93ad") for k in range(8)]
            for k in range(3): a.cyl(2, 13, "#b9c0d4", x - 11 - k * 4.8, -2, -26, n=16).dome(2, "#d5dbe8", x - 11 - k * 4.8, 11, -26); a.cyl(2.04, .7, "#ffb04a", x - 11 - k * 4.8, 8, -26, n=16)
        for x, h in ((-140, 34), (-88, 40), (-36, 38), (30, 42), (100, 36), (136, 42)): a.cyl(1.9, h, "#d98a74", x, -2, -20, top=1.3, n=16); [a.cyl(1.98 - .6 * t, 2, "#fff3e2", x, h * t, -20, n=16) for t in (.6, .76, .92)]; a.ball(.5, "#ff4b4b", x, h - 1.4, -20, lit=True, glow="#ff6b6b")
        for x in (38, 118): a.cyl(7, 12, "#9fb8d8", x, -2, -14, n=30); [a.box(.5, 15, .5, "#5a7090", x + math.sin(t) * 7.4, -2, -14 + math.cos(t) * 7.4) for t in np.linspace(-1.5, 1.5, 9)]; [a.ring(7.4, .22, "#5a7090", x, y, -14, flat=True) for y in (4, 8.6, 13)]             # gasometers
        for i, x in enumerate(np.linspace(-146, 146, 16)):
            w, h = q.uniform(12, 17), q.uniform(5.5, 10); c = a.pick(["#e9a98f", "#a9c4e8", "#f0cf9a", "#b9b6d4", "#a8d4c4"]); a.box(w, h + 3, 8, c, x, -3, 0)
            if i % 2: [a.poly([(0, 0), (w / 5, 0), (0, 2.8)], 8, "#fff6e6", x - w / 2 + k * w / 5, h, 0) for k in range(5)]
            else: a.box(w + .5, .6, 8.4, shade(c, .8), x, h, 0).box(3, 1.6, 3, "#c9ced9", x - 2, h + .6, 0).cyl(.5, 3, "#8a93ad", x + 3, h + .6, 0)
            a.windows(x - w / 2 + .6, x + w / 2 - .6, 1, h - .6, 4.1, int(w / 2.2), 2, 1.2, 1.1, .6, bars=False, frame=shade(c, .82), glass="#dff0ff"); a.box(2.6, 3.4, .2, shade(c, .66), x + w * .2, -1, 4.2)
        for z, y in ((5, 5), (5.4, 6.4)): a.line([(-154, y, z), (154, y, z)], .34, "#ffb04a" if y < 6 else "#c9ced9"); [a.box(.4, 7, .4, "#8a93ad", -148 + i * 12, 0, 5.2) for i in range(26)] if y < 6 else None
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    def hall(c, w, sign):
        def fn(a):
            h = 7.6; a.box(w, h, 8, c, 0, 0, 0).box(w + .1, 1, 8.1, shade(c, .74), 0, 0, 0); [a.box(.5, h, .3, shade(c, .86), -w / 2 + .3 + i * (w - .6) / 5, 0, 4) for i in range(6)]
            for k in range(5): x = -w / 2 + k * w / 5; a.poly([(0, 0), (w / 5, 0), (0, 3)], 8, "#fff6e6", x, h, 0).poly([(.1, .3), (w / 5 - .8, .3), (.1, 2.5)], 8.1, "#a9d8f5", x + .1, h, 0, lit=True).box(w / 5, .24, 8.3, shade(c, .7), x + w / 10, h - .1, 0)
            for k in range(5):
                x = -w / 2 + (k + .5) * w / 5
                if k not in (1, 3): a.window(x, 3.6, 4.06, w / 5 * .62, 2.2, "#fffaf0", sill=shade(c, .7)).box(.08, 2.2, .3, "#fffaf0", x - .5, 3.6, 4.1).box(.08, 2.2, .3, "#fffaf0", x + .5, 3.6, 4.1)
            a.box(3.4, 4.4, .3, "#5a5470", w * .2, 0, 4.1); [a.box(3.2, .1, .36, "#7a7490", w * .2, .5 + i * .55, 4.12) for i in range(7)]; [a.box(.6, .3, .4, "#ffc928" if i % 2 else INK, w * .2 - 1.5 + i * .6, 4.4, 4.14) for i in range(6)]
            a.gear(1.5, 12, .4, "#ffc928", -w * .2, 5, 4.3); a.lamp(-w / 2 - .7, 4.4, 4.6).chimney(w * .36, h + .6, -2, 4.6, 1.4, "#d98a74").cyl(.5, 2.4, "#c9ced9", -w * .1, h + 1, -2).cyl(.6, .3, "#8a93ad", -w * .1, h + 3.4, -2); a.pole((-w / 2 - .4, 0, 3), (-w / 2 - .4, h, 3), .24, "#ffb04a").pole((-w / 2 - .4, h * .6, 3), (-w / 2 + .6, h * .6, 4.2), .24, "#ffb04a")
        return fn
    s.pic("hall1", hall("#f0957a", 21, 0), 26, -10).pic("hall2", hall("#7fb2e8", 21, 1), 26, 10)
    def silos(a):
        for i, (x, h, c) in enumerate(((-4.6, 8, "#d5dbe8"), (0, 9.6, "#eef0f6"), (4.6, 8, "#d5dbe8"))):
            [a.box(.24, 2, .24, "#5a5470", x + q * 1.4, 0, z) for q in (-1, 1) for z in (-1, 1.4)]; a.cone(1.9, 1.9, "#b9c0d4", 0, 0, 0) if False else a.turned([(.4, 0), (2, 1.6)], "#b9c0d4", x, .7, 0).cyl(2, h - 2.4, c, x, 2.3, 0, n=26).dome(2, "#c3cade", x, h - .1, 0, .6).cyl(2.05, .5, ("#ff6b5d", "#ffc928", "#4a9dff")[i], x, h - 1.8, 0, n=26); [a.cyl(2.03, .08, "#aab2c8", x, 3 + k * 1.1, 0, n=26) for k in range(int(h / 1.1) - 3)]
            [a.box(.5, .08, .1, "#5a5470", x + 1.2, 2.4 + k * .5, 1.64) for k in range(int((h - 2.4) / .5))]
        a.line([(-4.6, 9.2, 0), (-4.6, 11.2, 0), (4.6, 11.2, 0), (4.6, 9.2, 0)], .3, "#ffb04a").line([(0, 10.8, 0), (0, 11.2, 0)], .3, "#ffb04a").line([(4.6, 11.2, 0), (7.4, 11.2, 0), (7.4, 0, 0)], .3, "#ffb04a").cyl(.5, .2, "#ff6b5d", 7.4, 4, .4, rx=90)
    s.pic("silos", silos, 27, 0, 5)
    for i, (r, n, c) in enumerate(((3, 12, "#ffc928"), (1.9, 9, "#c9ced9"), (2.4, 10, "#ff6b5d"))): s.pic(f"gear{i + 1}", lambda a, r=r, n=n, c=c: a.gear(r, n, .7, c), 28, 0, 0)
    def press(a):
        for q in (-1, 1): a.box(1.1, 8.4, 2.8, "#ff6b5d", q * 2.8, 0, 0, r=.1).box(1.14, .5, 2.84, "#c94a42", q * 2.8, 1, 0).box(.6, 1.2, .1, "#ffc928", q * 2.8, 4, 1.42); [a.cyl(.1, .1, "#fffaf0", q * 2.8, 5.6 + k * .5, 1.44, rx=90, lit=k == 0, glow="#8fffb0") for k in range(3)]
        a.box(7.6, 2, 3.4, "#ff6b5d", 0, 8, 0, r=.15).cyl(.7, 1.2, "#c9ced9", 0, 6.9, 0).box(4, .7, .1, "#fffaf0", 0, 8.7, 1.74); [a.box(.5, .72, .14, INK if k % 2 else "#ffc928", -1.75 + k * .5, 8.7, 1.76, rz=0) for k in range(8)]; a.ball(.35, "#ffb52e", 2.6, 10.2, 0, lit=True, glow="#ffcf6a").cyl(.4, .16, "#5a5470", 2.6, 10, 0).line([(-3, 10, 0), (-3, 10.9, 0), (-4.4, 10.9, 0), (-4.4, 0, 0)], .17, "#8a93ad")
    s.pic("press", press, 28, -8).pic("head", lambda a: (a.cyl(.42, 3.4, "#e8ebf3", 0, .8, 0), a.box(3.2, .8, 2.2, "#8a93ad", 0, 0, 0, r=.08), a.box(3.3, .2, 2.3, "#ffc928", 0, .1, 0)), 28, -8)
    def belt(a):
        a.box(12.2, .34, 2.2, "#4a4660", 0, 1.5, 0, r=.12).box(12, .3, 2.4, "#ff9d2e", 0, 1.16, 0); [a.cyl(.26, 2.44, "#c9ced9", -5.6 + i * 1.02, 1.3, 0, rx=90, n=12) for i in range(12)]; [a.box(.3, 1.2, .3, "#8a93ad", x, 0, z) for x in (-4.6, 0, 4.6) for z in (-.8, .9)]; [a.pole((x - .1, .1, .9), (x + 2, 1.1, .9), .07, "#8a93ad") for x in (-4.6, 0)]; a.box(.5, .4, .2, "#5a5470", 2.8, 1.1, 1.24).ball(.08, "#8fffb0", 2.7, 1.3, 1.36, lit=True, glow="#8fffb0", n=6)
    s.pic("belt", belt, 30, 0, 6)
    s.pic("crate1", lambda a: a.crate(0, 0, 0, 1.6), 31, -14).pic("crate2", lambda a: (a.box(1.6, 1.2, 1.5, "#e8c08a"), a.box(.3, 1.22, 1.52, "#ff6b5d"), a.box(.5, .4, .04, "#fffaf0", -.5, .5, .77)), 31, -14).pic("crate3", lambda a: (a.cyl(.7, 1.5, "#4a9dff"), [a.cyl(.73, .1, "#2f6fc4", 0, y, 0) for y in (.4, 1)], a.box(.5, .5, .1, "#ffd23d", 0, .5, .68)), 31).pic("crate4", lambda a: (a.box(1.7, 1, 1.4, "#3fb87f", r=.1), a.gear(.4, 8, .1, "#ffc928", 0, .5, .74)), 31, -10)
    def arm(a):                                                                    # a robot arm
        a.cyl(1.2, .6, "#5a5470").cyl(.9, .9, "#ffb52e", 0, .6, 0).ball(.7, "#ffb52e", 0, 1.8, 0).pole((0, 1.8, 0), (-1.4, 4.8, 0), .42, "#ffb52e", n=14).cyl(.62, 1.2, "#5a5470", -1.4, 4.8, 0, rx=90).pole((-1.4, 4.8, 0), (1.8, 5.6, 0), .32, "#ffc95c", n=14).cyl(.44, .9, "#5a5470", 1.8, 5.6, 0, rx=90).pole((1.8, 5.6, 0), (2.2, 4.2, 0), .2, "#ffb52e").box(.9, .2, .5, "#5a5470", 2.2, 4, 0); [a.pole((2.2 + q * .4, 4, 0), (2.2 + q * .5, 3.2, 0), .1, "#c9ced9") for q in (-1, 1)]; a.crate(2.25, 2.3, 0, .9).line([(-.4, 1.4, .6), (-1.6, 2.6, .7), (-1.9, 4.4, .6), (-1.4, 5.3, .5)], .08, "#ff6b5d")
    s.pic("arm", arm, 31)
    def panel(a):
        a.box(3.2, 2.4, 1, "#8fa8c8", 0, .2, 0, r=.1).box(3.4, .3, 1.2, "#5a5470", 0, 0, 0).box(1.4, .9, .1, "#2f4a5a", -.7, 1.4, .52).line([(-1.3, 1.7, .6), (-1, 2, .6), (-.8, 1.6, .6), (-.5, 2.1, .6), (-.2, 1.8, .6)], .04, "#8fffb0", lit=True, glow="#8fffb0"); [a.cyl(.16, .14, c, .5 + (i % 3) * .42, 1.5 + (i // 3) * .42, .52, rx=90, lit=True, glow=c) for i, c in enumerate(("#ff6b5d", "#ffd23d", "#5fe08a", "#6fc0ff", "#ffffff", "#ff6b5d"))]; [a.box(.1, .5, .3, "#fffaf0", -1.1 + i * .4, .7, .6, rz=(-1) ** i * 14) for i in range(6)]
        a.line([(1.6, 1, 0), (2.4, 1, 0), (2.4, 0, 0)], .12, "#ffb04a").barrel(-2.6, 0, .2, .55, 1.4, "#4a9dff", "#2f6fc4").barrel(3.5, 0, .3, .55, 1.4, "#ff6b5d", "#c94a42")
    s.pic("panel", panel, 33, -10)
    def lift(a):                                                                   # a forklift with a pallet
        a.box(2.6, 1.2, 1.7, "#ffb52e", -.6, .5, 0, r=.2).box(.7, 1.4, 1.6, "#5a5470", -1.8, .5, 0, r=.15).box(.8, .3, 1, "#3a3a52", -.7, 1.7, 0).box(.2, .9, 1, "#3a3a52", -1.1, 1.8, 0); [a.pole((x, 1.6, z), (x2, 3.6, z), .08, "#3a3a52") for x, x2 in ((.4, .1), (-1.7, -1.5)) for z in (-.7, .7)]; a.box(2.1, .16, 1.7, "#ffb52e", -.7, 3.6, 0).box(.2, 3.4, 1.2, "#5a5470", .9, .2, 0).box(1.7, .12, .2, "#8a93ad", 1.8, .5, .4).box(1.7, .12, .2, "#8a93ad", 1.8, .5, -.4); [a.wheel(.46, "#3a3a52", x, .46, .8, .3) for x in (-1.6, .4)]; a.crate(1.9, .66, 0, 1.3).box(.9, .7, .8, "#e8c08a", 1.8, 2, 0).ball(.16, "#ff8a3c", -.7, 3.9, 0, lit=True, glow="#ffb05a")
    s.pic("lift", lift, 33)
    def pipes(a):
        for y, c, r in ((1.2, "#ff6b5d", .3), (2.2, "#c9ced9", .36), (3.2, "#4a9dff", .3)): a.cyl(r, 9, c, 0, y, 0, rz=90, n=16); [a.cyl(r + .1, .2, shade(c, .8), x, y, 0, rz=90, n=16) for x in (-3, 0, 3)]
        [a.box(.3, 3.9, .5, "#5a5470", x, 0, -.3) for x in (-4, 4)]; a.cyl(.6, .14, "#ffc928", -1.4, 2.2, .6, rx=90, n=18).ring(.6, .1, "#ffc928", -1.4, 2.2, .7).cyl(.42, .2, "#fffaf0", 1.6, 1.8 + 1.9, 0, rx=90).pole((1.6, 3.2, 0), (1.6, 3.5, 0), .1, "#8a93ad").pole((1.6, 3.7, .12), (1.8, 3.9, .12), .04, "#ff4b4b"); [a.ball(.3 + .1 * i, "#ffffff", 3.2 + i * .3, 3.8 + i * .4, 0, n=9) for i in range(3)]
    s.pic("pipes", pipes, 31)
    s.pic("rail", lambda a: ([a.box(.26, 1.3, .26, "#ffc928" if i % 2 else "#4a4660", -4 + i * 2, 0, 0) for i in range(5)], a.box(8.6, .3, .14, "#ffc928", 0, .9, .12), [a.push() and a.box(.34, .32, .16, "#4a4660").pop(-3.9 + i * .78, .9, .13) for i in range(11)], a.box(8.6, .16, .12, "#c9ced9", 0, .4, .1)), 30)


SHEETS = {"windfarm": windfarm, "mushrooms": mushrooms, "fair": fair, "scrapyard": scrapyard, "factory": factory}
