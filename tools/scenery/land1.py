# castle, harbour, alps, snow, ruins
from artkit import *

S, S2, S3 = "#dcd6e8", "#c3bcd6", "#a79fc2"


def tower(a, x, y, z, r, h, roof, crown=True, win=2, body=S):
    a.turned([(0, 0), (r * 1.14, 0), (r, h * .12), (r, h * .84), (r * 1.24, h * .92), (r * 1.24, h), (0, h)], body, x, y, z, 20)
    a.cyl(r * 1.06, .3, S3, x, y + h * .82, z, n=20)
    for i in range(int(h / 1.5)):                                                  # stones
        t = a.rnd(-1.2, 1.2); a.box(r * .42, .42, .2, shade(body, a.pick([.88, .93, 1.3])), x + math.sin(t) * r, y + h * .1 + i * 1.12, z + math.cos(t) * r * .98, ry=math.degrees(t), r=.06)
    for i in range(12): t = i / 12 * math.tau; a.box(r * .26, .7, .24, S3, x + math.sin(t) * r * 1.13, y + h * .86, z + math.cos(t) * r * 1.13, ry=math.degrees(t))  # corbels
    if crown:
        for i in range(12): t = (i + .5) / 12 * math.tau; a.box(r * .38, 1.0, .4, body, x + math.sin(t) * r * 1.16, y + h, z + math.cos(t) * r * 1.16, ry=math.degrees(t))
    for i in range(win): a.box(.62, 1.7, .3, "#5d5a86", x + (.35 if i % 2 else -.35) * r, y + h * (.62 - .24 * i), z + r * .97, lit=True).cyl(.31, .3, "#5d5a86", x + (.35 if i % 2 else -.35) * r, y + h * (.62 - .24 * i) + 1.7, z + r * .97, rx=90, lit=True, n=10)
    if roof:
        R = r * 1.34
        a.turned([(R, 0), (R * .92, .1), (R * .52, r * 1.35), (0, r * 3.1)], roof, x, y + h + .5, z, 20)
        for k in range(1, 5): t = k / 5.6; a.cyl(R * (1 - t) * .93 + .06, .16, shade(roof, .8), x, y + h + .5 + r * 3.1 * t * .93, z, n=20)
        a.ball(r * .15, "#ffd23d", x, y + h + .5 + r * 3.1, z, n=10)


def castle(s):
    def keep(a):
        a.rock(15, "#a9a3bd", -20, -9, 0, 1.5, .5, .7, 3, sub=2).rock(16, "#b6b0c8", 16, -9.5, 1, 1.6, .5, .7, 5, sub=2).rock(12, "#a9a3bd", 0, -7.4, 4, 1.7, .4, .6, 8, sub=2)
        a.box(18, 21, 12, S, 1, 2, -6).crenels(18, 1, 23, -6, 12.6, S, 1.2)                                                 # the great hall
        a.box(19, .7, 13, S3, 1, 22.2, -6).stones(-7, 9, 3, 20, .06, S, 44)
        a.windows(-6, 8, 12, 20, .05, 4, 1, 1.1, 2.6, .8, "arch")
        a.gable(11, 7, 13, "#5a7fd0", 1, 23, -8, trim="#7f9fe4")
        for x, y, z, r, h, c in ((-9.5, 2, -4, 2.7, 27, "#e8625a"), (11, 2, -4, 3.1, 31, "#e8625a"), (3, 14, -11, 2.4, 25, "#8f6fd6"), (-22, 0, 2, 3.4, 16, "#4f86dc"), (24, 0, 2, 3.4, 17, "#4f86dc")): tower(a, x, y, z, r, h, c)
        for x, w in ((-14, 14), (16, 14)):                                                                                   # curtain walls
            a.box(w, 9.5, 3, S, x, 0, 4).crenels(w, x, 9.5, 4, 3.4, S).box(w, .5, 3.4, S3, x, 8.9, 4).stones(x - w / 2, x + w / 2, .5, 8.4, 5.55, S, 16)
            for i in range(4): a.box(.36, 1.7, .3, "#5d5a86", x - w * .36 + i * w * .24, 5, 5.5)
        for x in (-5.4, 7.4): tower(a, x, 0, 5.4, 2.3, 13.5, None, win=1)                                                     # the gatehouse
        a.box(10, 12, 4, S2, 1, 0, 5).crenels(10, 1, 12, 5, 4.4, S2).box(4.6, 5, .3, "#4b4763", 1, 0, 7.1).cyl(2.3, .3, "#4b4763", 1, 5, 7.1, rx=90)
        for i in range(-2, 3): a.box(.16, 6.6, .3, "#8a7a6a", 1 + i * .8, .4, 7.25)
        for i in range(4): a.box(4.4, .16, .3, "#8a7a6a", 1, 1 + i * 1.5, 7.25)
        a.box(5, .4, 7, "#a0713e", 1, -.6, 11); [a.box(5.04, .06, .12, "#7d5530", 1, -.18, 8 + i) for i in range(7)]
        for q in (-1, 1): a.pole((1 + q * 2.3, 7.6, 7.2), (1 + q * 2.3, -.1, 14), .09, "#5a5470")
        for x, c in ((-11, "#e8625a"), (-17, "#ffc928"), (13, "#ffc928"), (19, "#e8625a")): a.poly([(-.9, 0), (0, -.9), (.9, 0), (.9, 3.9), (-.9, 3.9)], .14, c, x, 3, 5.8).ball(.42, "#fffaf0", x, 5.4, 5.9, sz=.3)
        a.flag(11, 43, -4, "#ffc928", 4, 3.4).flag(-9.5, 38, -4, "#ffc928", 3.6, 3).flag(3, 47, -11, "#e8625a", 4, 3.4).flag(-22, 27, 2, "#e8625a", 3, 2.6).flag(24, 28, 2, "#e8625a", 3, 2.6)
        for x, z, r in ((-28, 6, 1.6), (-12, 9, 1.3), (12, 9, 1.4), (30, 6, 1.7), (-6, 10, 1), (20, 9, 1.1)): a.bush(x, z, r, "#5cb06a", y=-2)
        a.pine(-31, 3, 9, "#46a56a", y=-2).pine(34, 3, 10, "#3f9c66", y=-2).pine(37, 6, 7, "#4fb075", y=-3)
    s.pic("keep", keep, 19, -12, 4)

    def far(a):
        q = np.random.default_rng(5)
        for i, x in enumerate(np.linspace(-150, 150, 11)): peak(a, x + q.uniform(-7, 7), -40, q.uniform(24, 34), q.uniform(30, 52), "#9fb1dc", "#ffffff", .5, i + 2)
        f = lambda x: 9 + 5 * math.sin(x / 26 + 1) + 2.5 * math.sin(x / 9)
        slope(a, f, -152, 152, -12, -2, ["#8fc6a4", "#85bd9c", "#99cfac"], seed=2); wood(a, f, -150, 150, -11, 90, 5, 9, "pine pine round", ("#6fb596", "#7cc0a0", "#64a98b"))
        f2 = lambda x: 5 + 3 * math.sin(x / 19 + 4) + 1.5 * math.sin(x / 7)
        slope(a, f2, -152, 152, 2, -2, ["#a3d79a", "#98cf92", "#aede9f"], seed=3); wood(a, f2, -150, 150, 3, 70, 4, 7, "round pine", ("#7cc48a", "#8acf90", "#70b981"))
        for x, h in ((-96, 10), (-58, 13), (88, 12)): tower(a, x, f2(x) - 1, 5, 1.8, h, "#c9837a", win=1); a.box(8, 4.4, 4, S2, x + 5, f2(x) - 2, 5).crenels(8, x + 5, f2(x) + 2.4, 5, 4, S2)
        for i in range(16):                                                                                                 # fields and far villages
            x = -140 + i * 18.5; y = f2(x) - 3
            for k in range(3): a.box(3, 2, 2.6, "#fff3dc", x + k * 3.6, y + (k % 2), 7 + k).gable(3, 1.7, 2.6, a.pick(["#e0786a", "#d9925a"]), x + k * 3.6, y + 2 + (k % 2), 7 + k)
    s.pic("far", far, 13, 0, 3, ow=3)

    def timbered(w, h, wall, roof, jet=0, kind=0):
        def fn(a):
            d = w * .8; T = "#8a5a36"
            a.box(w * .98, h * .5, d, "#c9c2d4", 0, 0, 0).stones(-w / 2, w / 2, .1, h * .48, d / 2 + .03, "#c9c2d4", 16, .7)
            a.box(w * 1.08, h * .56, d * 1.06, wall, 0, h * .5, 0)
            z = d * .53 + .05; y0 = h * .5; H = h * .56
            for y in (y0, y0 + H * .5, y0 + H - .2): a.box(w * 1.1, .24, .16, T, 0, y, z)
            for i in range(6): a.box(.24, H, .16, T, -w * .53 + i * w * 1.06 / 5, y0, z)
            for q in (-1, 1): a.box(.2, H * .62, .14, T, q * w * .43, y0 - .06, z, rz=q * 38).box(.2, H * .62, .14, T, q * w * .43, y0 + H * .45, z, rz=-q * 38)
            a.gable(w * 1.08, w * .72, d * 1.06, roof, 0, h * 1.06, 0, trim=shade(roof, .74), over=.2)
            for q in (-1, 0, 1): a.box(.22, w * (.56 if not q else .34), .16, T, q * w * .22, h * 1.06, d * .53 + .12)
            a.box(w * .8, .22, .16, T, 0, h * 1.06 + w * .16, d * .53 + .12)
            a.window(0, h * 1.06 + w * .24, d * .53 + .2, .9, 1.0, T)
            for x in (-w * .3, w * .3): a.window(x, y0 + H * .3, z + .06, 1.05, 1.15, "#fffaf0", shutters="#5a9a78" if kind else "#c9605a", box="#ff8fc0")
            a.door(-w * .22, 0, d / 2 + .08, 1.3, 2.1, "#8a5a36", "#a89fb8", arch=True).window(w * .22, h * .16, d / 2 + .06, 1.3, 1.2)
            a.chimney(w * .34, h * 1.1, -d * .1, w * .62)
            for i in range(7): t = i / 6; [a.box(d * 1.24, .12, .1, shade(roof, .82), q * (w * .65 * (1 - t) + .1), h * 1.06 + w * .72 * t, 0, ry=90) for q in (-1, 1)]
            a.barrel(w * .62, 0, d * .42, .45, 1.1).bush(-w * .62, d * .4, .7, "#5cb85a", "#ff8fc0").grass(w * .1, d * .6, .5)
        return fn
    s.pic("house1", timbered(6.2, 5.4, "#fff6e4", "#e0786a"), 30, -20).pic("house2", timbered(5.2, 4.8, "#ffe9c4", "#d9925a", kind=1), 30, 18).pic("house3", timbered(7.2, 6.4, "#f7eef6", "#c9685e", kind=1), 27, -16)

    def mill(a):                                                                                                            # a water mill with its wheel
        timbered(6.4, 5.6, "#fff6e4", "#8f7ad0", kind=1)(a)
        a.box(1.4, .5, 1.4, "#8a5a36", 5, 2.8, 1.4)
        a.ring(2.7, .2, "#a0713e", 5.4, 2.4, 1.6).ring(2.7, .2, "#a0713e", 5.4, 2.4, 2.9).ring(1.7, .13, "#b98048", 5.4, 2.4, 2.95)
        for i in range(12): t = i / 12 * math.tau; a.box(.9, .16, 1.5, "#c48d55", 5.4 + math.cos(t) * 2.7, 2.4 + math.sin(t) * 2.7 - .08, 2.25, rz=math.degrees(t)); a.pole((5.4, 2.4, 2.9), (5.4 + math.cos(t) * 2.7, 2.4 + math.sin(t) * 2.7, 2.9), .08, "#a0713e")
        a.cyl(.4, 2.2, "#6a6478", 5.4, 2.4, 2.3, rx=90).box(5, .5, 3.4, "#6fc4ee", 6, 0, 2.6, r=.2).box(6.4, .7, .6, "#c3bcd6", 6, 0, 4.4, r=.2).box(.6, .7, 3.6, "#c3bcd6", 9, 0, 2.6, r=.2)
    s.pic("mill", mill, 28, -14)

    def church(a):
        a.box(8, 5.4, 5.6, "#efe9f4", 2.4, 0, 0).saddle(8, 3.6, 5.6, "#7f8fc8", 2.4, 5.4, 0, rows=5)
        a.windows(-.6, 6, 1.4, 5, 2.85, 3, 1, .9, 2, .9, "arch", glass="#8fb4f0")
        a.box(3.8, 10, 4, "#efe9f4", -3.2, 0, .6).stones(-5, -1.4, .2, 9.6, 2.65, "#efe9f4", 14).box(4.3, .5, 4.5, S3, -3.2, 9.8, .6)
        a.cone(3.1, 7.4, "#7f8fc8", -3.2, 10.3, .6, 4, 45).ball(.24, "#ffd23d", -3.2, 17.8, .6).door(-3.2, 0, 2.7, 1.5, 2.2, "#a0612e", arch=True)
        a.cyl(1, .2, "#fffaf0", -3.2, 7.6, 2.66, rx=90).box(.14, .8, .3, INK, -3.2, 7.6, 2.72).box(.5, .14, .3, INK, -3, 7.6, 2.72)
        a.bush(6.6, 3.4, .8).bush(-.6, 3.6, .6, flower="#ffd23d")
    s.pic("church", church, 28, -18)

    def well(a):
        a.cyl(1.5, 1.3, S2, 0, 0, 0, n=20).cyl(1.2, .1, "#5a88b8", 0, 1.26, 0)
        for i in range(24): t = a.rnd(-1.5, 1.5); a.box(.5, .3, .16, shade(S2, a.pick([.85, .92, 1.3])), math.sin(t) * 1.5, .1 + (i % 4) * .32, math.cos(t) * 1.5, ry=math.degrees(t), r=.05)
        a.cyl(1.66, .24, S3, 0, 1.2, 0, top=1.6)
        for q in (-1, 1): a.box(.22, 3, .22, "#8a5a36", q * 1.3, 1, 0)
        a.cyl(.13, 2.8, "#a0713e", 0, 3.2, 0, rz=90).saddle(3.6, 1.3, 2.4, "#e0786a", 0, 3.7, 0, rows=4).pole((.2, 3.2, 0), (.2, 2.1, 0), .05, "#6a5a48").turned([(0, 0), (.24, 0), (.32, .5), (.28, .5), (0, .1)], "#b57d46", .2, 1.6, 0)
        a.flower(-2, .4, .7).flower(-2.3, .6, .5, "#ffd23d", "#ff9f1c").grass(1.9, .6, .6).rock(.4, S2, 2.2, 0, .5)
    s.pic("well", well, 34, -10)

    def stall(c, goods):
        def fn(a):
            for q in (-1, 1): a.box(.18, 3, .18, "#8a5a36", q * 1.9, 0, .7).box(.18, 3.5, .18, "#8a5a36", q * 1.9, 0, -.7)
            a.box(4.2, 1.1, 1.5, "#c48d55", 0, 0, .2); [a.box(.06, 1.1, .1, "#8a5a36", -2 + i * .5, 0, 1) for i in range(9)]
            a.box(4.5, .16, 1.9, "#a0713e", 0, 1.1, .2).awning(4.6, 2, c, "#fffaf0", 0, 3.5, -.6, 8)
            for i in range(3):
                a.box(1.1, .4, .9, "#a0713e", -1.35 + i * 1.35, 1.26, .4)
                for k in range(8): a.ball(.22, goods[i], -1.7 + i * 1.35 + (k % 4) * .23, 1.72 + (k // 4) * .14, .22 + (k // 4) * .34, n=10)
            a.barrel(2.9, 0, .4, .45, 1.1).sack(-2.9, 0, .5, .5)
        return fn
    s.pic("stall1", stall("#e8625a", ("#ff6b5d", "#ffc928", "#7bd05f")), 34, -12).pic("stall2", stall("#4f86dc", ("#ffb04a", "#c98cff", "#ff8fc0")), 34, 12)

    def cart(a):
        a.box(3.6, .2, 1.7, "#a0713e", 0, 1.2, 0); [a.box(3.6, .22, .12, "#c48d55", 0, 1.4 + i * .3, q * .85) for i in range(3) for q in (-1, 1)]
        a.wheel(.85, "#a0713e", .2, .85, 1.05, .2, "#c48d55").wheel(.85, "#a0713e", .2, .85, -1.05, .2, "#c48d55").pole((1.8, 1.3, .5), (4, .5, .5), .1, "#8a5a36")
        for i in range(26): a.ball(a.rnd(.4, .62), a.pick(["#f0cb62", "#e6bb4c", "#f7da80"]), a.rnd(-1.5, 1.5), 2.1 + a.rnd(0, 1), a.rnd(-.6, .7), n=9)
        a.pole((-.6, 2.4, .8), (-1.7, 4.4, .9), .06, "#8a5a36")
    s.pic("cart", cart, 32, -14)

    def targets(a):
        for i, (x, c) in enumerate(((-1.8, "#e8625a"), (1.6, "#4f86dc"))):
            for q in (-1, 1): a.pole((x + q * .9, 0, .5), (x, 2.9, -.2), .09, "#8a5a36")
            a.pole((x, 0, -1), (x, 2.7, -.2), .09, "#8a5a36")
            for r, k in ((1.1, "#f0d58c"), (.9, c), (.62, "#fffaf0"), (.32, c)): a.cyl(r, .3 + (1.2 - r) * .1, k, x, 1.75, .25, rx=90, n=24)
            a.pole((x + .1, 1.8, .4), (x + .5, 2.1, 1.7), .05, "#a0612e").cone(.14, .3, "#fffaf0", x + .5, 1.98, 1.7)
        a.grass(-3, 0, .6).grass(3, .2, .5)
    s.pic("targets", targets, 34, -8)

    def oak(c, seed): return lambda a: a.tree(0, 0, 7, c)
    s.pic("oak1", oak("#74cc68", 1), 30, seed="o1").pic("oak2", oak("#5fbe78", 2), 30, seed="o2")
    s.pic("wall", lambda a: (a.box(9, 1.5, .9, S2, 0, 0, 0, r=.1).stones(-4.5, 4.5, .1, 1.4, .47, S2, 26, .8).box(9.2, .26, 1.1, S3, 0, 1.45, 0, r=.08), a.bush(-3.6, .8, .55, "#5cb85a", "#ffffff"), a.grass(1, .7, .6), a.grass(3.6, .7, .5), a.bush(2.2, .7, .4)), 30)



def cottage(a, x, y, z, w, h, wall, roof, k=0):                                     # a small house for the distance
    a.box(w, h, w * .8, wall, x, y, z)
    if k % 2: a.gable(w, w * .55, w * .8, roof, x, y + h, z)
    else: a.saddle(w, w * .42, w * .8, roof, x, y + h, z, rows=3)
    for i in range(2): a.box(w * .17, h * .3, .14, "#5d7fa8", x + (i - .5) * w * .5, y + h * .48, z + w * .4, lit=a.rnd() < .7)
    a.box(w * .18, h * .4, .14, "#8a5a36", x, y, z + w * .4)
    if k % 3 == 0: a.box(w * .14, w * .34, w * .14, "#c9826a", x + w * .28, y + h + w * .2, z)


def harbour(s):
    PASTEL = ["#ffd9c9", "#fff2d0", "#cfe8f7", "#ffd0dd", "#d6f0d8", "#ffe39a", "#ffffff"]
    ROOF = ["#e0786a", "#d9925a", "#c9685e", "#6f8fc8"]
    def far(a):
        for i, (x, w, h, sd) in enumerate(((-118, 62, 27, 1), (-62, 34, 13, 2), (60, 36, 15, 3), (112, 70, 33, 4), (-150, 40, 38, 5), (150, 40, 24, 6))):
            peak(a, x, -30, w * .62, h * 1.25, "#9fc0c9", "", 2, sd, squash=.4, y=-3)
            f = lambda X, x=x, w=w, h=h: max(-3, h * .62 * (1 - ((X - x) / (w * .56)) ** 2))
            slope(a, f, x - w * .56, x + w * .56, -14, -3, ["#9fd6a0", "#93cb97", "#aee0a6"], depth=10, seed=sd)
            wood(a, f, x - w * .44, x + w * .44, -13, int(w * .5), 3.4, 6.4, "round pine round", ("#6fb98a", "#82c78e", "#5fab80"))
            n = int(w / 4.6)
            for r in range(3):                                                     # a town stacked up from the water
                for k in range(n - r * 3):
                    X = x + (k - (n - r * 3 - 1) / 2) * 4.1 + a.rnd(-.4, .4); cottage(a, X, -1.6 + r * 3.0 + a.rnd(0, .7), 2 - r * 4.4, 3.7, a.rnd(2.6, 4.2), a.pick(PASTEL), a.pick(ROOF), k)
            a.box(w * .9, 1.4, 2, "#b9b3c4", x, -2.6, 5)
            for k in range(int(w / 7)): X = x - w * .4 + k * 7; a.box(2.6, .7, 1, a.pick(["#e8625a", "#4f86dc", "#ffc928"]), X, -1.6, 8, r=.2).cyl(.1, 3.6, "#8a5a36", X, -1.2, 8, n=5)
        tower(a, -86, 0, 4, 1.7, 13, "#e8625a", win=1); a.rock(5, "#a59cb5", -86, -3, 4, 1.4, .5, 1, 2)
        for x in (-30, 26, 4):                                                      # sails out at sea
            a.box(3.4, .9, 1.2, "#ffffff", x, -1.6, 0, r=.3).poly([(0, 0), (2, 0), (0, 5.4)], .1, a.pick(["#ff8f7a", "#ffffff"]), x + .15, -.6, 0).poly([(0, 0), (-1.5, 0), (0, 4.6)][::-1], .1, "#ffffff", x - .1, -.6, 0)
    s.pic("far", far, 13.6, 0, 2, crop=(-148, 148))

    def light(a):
        for i, (x, z, r) in enumerate(((0, 0, 5), (-5.4, 1, 3.4), (5.6, .6, 3.8), (2, 3.8, 2.8), (-2.6, 4, 2.4), (9.4, 1.6, 2.2), (-9, 2, 1.8))): a.rock(r, a.pick(["#a9a1b8", "#b8b0c5", "#9c94ad"]), x, -2.2, z, 1.2, .62, 1, i)
        a.cyl(2.7, .9, "#c3bcd6", 0, 1.3, 0, n=24)
        prof = lambda t: 2.15 - .85 * t
        for i in range(6): a.cyl(prof(i / 6), 2.35, "#e8564e" if i % 2 == 0 else "#fffaf0", 0, 2.2 + i * 2.35, 0, top=prof((i + 1) / 6), n=26)
        for i in range(4): a.box(.62, 1.1, .24, "#5d5a86", (.5 if i % 2 else -.4), 4.2 + i * 3, prof((2 + i * 3) / 14), lit=True).box(.86, .2, .3, "#c3bcd6", (.5 if i % 2 else -.4), 4 + i * 3, prof((2 + i * 3) / 14))
        a.door(0, 2.2, 2.1, 1.1, 1.8, "#4f86dc", arch=True)
        a.cyl(1.95, .34, "#4b4763", 0, 16.3, 0, n=26).cyl(1.05, 2, "#ffe89a", 0, 16.6, 0, n=16, lit=True, glow="#ffe89a")
        for i in range(8): t = i / 8 * math.tau; a.pole((math.cos(t) * 1.8, 16.6, math.sin(t) * 1.8), (math.cos(t) * 1.8, 17.7, math.sin(t) * 1.8), .06, "#4b4763").pole((math.cos(t) * 1.08, 16.6, math.sin(t) * 1.08), (math.cos(t) * 1.08, 18.7, math.sin(t) * 1.08), .06, "#4b4763")
        a.ring(1.8, .07, "#4b4763", 0, 17.7, 0, flat=True).turned([(1.5, 0), (1.2, .4), (.5, 1.3), (0, 1.6)], "#e8564e", 0, 18.6, 0).ball(.24, "#ffd23d", 0, 20.4, 0).pole((0, 20.4, 0), (0, 21.8, 0), .05, "#4b4763")
        cottage(a, -5.2, 1.4, 2.4, 4.2, 2.5, "#fffaf0", "#e0786a", 0); a.fence(5, -5.4, 5, y=.8, h=.7, gap=.6)     # the keeper's
        for i in range(7): a.box(1.6, .3, .7, "#c3bcd6", 2.6 + i * .7, 1.9 - i * .5, 3.2 + i * .1)
        a.bush(-8, 3.4, .7, "#6cc07a", y=.4).grass(6.6, 3.4, .7, y=.6)
    s.pic("lighthouse", light, 24, 0)

    def stilts(a):                                                                  # fishermen's houses on stilts
        for i, (x, w, h, c, r) in enumerate(((-6.6, 5, 4, "#e8766a", "#8f7ad0"), (0, 5.6, 5.4, "#ffd76a", "#c9685e"), (6.8, 5.2, 4.4, "#7fc0ea", "#e0786a"))):
            for q in (-1, 1):
                for z in (-1.6, 1.8): a.cyl(.2, 3.2, "#8a5a36", x + q * w * .4, -1.6, z, n=8)
                a.pole((x + q * w * .4, 1.4, 1.8), (x - q * w * .4, -1, 1.8), .1, "#8a5a36")
            a.box(w, h, 4, c, x, 1.6, 0)
            for k in range(int(h / .55)): a.box(w * 1.004, .07, 4.03, shade(c, .84), x, 1.7 + k * .55, 0)
            a.gable(w, w * .52, 4, r, x, 1.6 + h, 0, trim="#fffaf0", over=.2).window(x - w * .22, 3.2, 2.05, 1.1, 1.2, sill="#fffaf0").window(x, 1.9 + h + w * .1, 2.3, .8, .8)
            a.door(x + w * .22, 1.6, 2.05, 1.1, 2, "#fffaf0", "#8a5a36")
            if h > 5: a.window(x - w * .22, 5.1, 2.05, 1.1, 1.1, box="#ff8fc0").window(x + w * .22, 5.1, 2.05, 1.1, 1.1, box="#ff8fc0")
        a.box(21, .3, 3, "#c48d55", 0, 1.4, 3.2); [a.box(.06, .34, 3.04, "#8a5a36", -10.2 + i * .7, 1.4, 3.2) for i in range(30)]
        for x in (-10, -5, 0, 5, 10): a.cyl(.17, 4, "#8a5a36", x, -1.6, 4.5, n=8)
        for i in range(8): a.box(.7, .5, .7, "#8fb0c0" if i % 2 else "#e6a55a", -9.4 + (i % 4) * .75, 1.7 + (i // 4) * .5, 4)      # lobster pots
        for i, c in enumerate(("#ff7a5c", "#ffffff", "#ffd23d")): a.ball(.3, c, 3 + i * .62, 2, 4.2).cyl(.1, .3, "#5a5470", 3 + i * .62, 2.2, 4.2, n=6)
        a.ring(.55, .16, "#ffffff", 9, 3.2, 2.2).line([(-3, 2.9, 4.5), (0, 2.3, 4.6), (3, 2.9, 4.5)], .05, "#fff3e2").cyl(.09, 1.3, "#8a5a36", -3, 1.6, 4.5, n=6).cyl(.09, 1.3, "#8a5a36", 3, 1.6, 4.5, n=6)
    s.pic("stilts", stilts, 28, -8, 6)

    def yacht(hull, main, jib):
        def fn(a):
            a.poly([(-3, 1.1), (-2.6, .1), (1.9, 0), (3.6, 1.3)], 1.6, hull).poly([(-3.06, 1.2), (-3, .9), (3.3, 1.05), (3.75, 1.4)], 1.7, "#fffaf0").poly([(-2.66, .25), (-2.6, 0), (1.9, -.06), (2.2, .22)], 1.66, shade(hull, .7))
            a.box(2.2, .6, 1.1, "#fffaf0", -.6, 1.2, 0, r=.15); [a.cyl(.17, .1, "#5d7fa8", -1.2 + i * .6, 1.5, .56, rx=90, n=10) for i in range(3)]
            a.cyl(.1, 8, "#a0713e", .5, 1.2, 0, n=8).pole((.5, 2, 0), (-2.8, 1.95, 0), .08, "#a0713e")
            L = [(.36, 2.1), (.36, 8.6), (-.6, 6.2), (-1.8, 3.8), (-2.7, 2.1)]; a.poly(L, .1, main)
            for t in (.24, .5, .74): a.poly([(.36, 2.1 + 6.5 * t), (.36, 2.24 + 6.5 * t), (-2.7 * (1 - t) - .1, 2.24 + 6.5 * t), (-2.7 * (1 - t) - .1, 2.1 + 6.5 * t)], .14, shade(main, .82))
            a.poly([(.7, 1.9), (3.4, 1.6), (.8, 7.8)], .1, jib).flag(.5, 9.1, 0, "#ff5d6c", .3, .9)
        return fn
    s.pic("yacht1", yacht("#e8564e", "#fffdf6", "#ffd23d"), 27, 0).pic("yacht2", yacht("#4f86dc", "#ff9fc4", "#fffdf6"), 27, 0).pic("yacht3", yacht("#3fb88a", "#ffffff", "#ff9d5c"), 24, 0)

    def trawler(a):
        a.poly([(-4.6, 1.6), (-4.2, .1), (3.6, 0), (5.4, 2.6), (3.4, 2)], 2.4, "#3f7fc4").poly([(-4.66, 1.8), (-4.6, 1.4), (3.4, 1.8), (5.3, 2.4), (5.5, 2.8), (3.4, 2.2)], 2.5, "#fffaf0").poly([(-4.3, .4), (-4.2, 0), (3.6, -.1), (3.9, .4)], 2.44, "#c9524a")
        a.box(2.8, 2, 1.9, "#fffaf0", 1, 1.8, 0, r=.12).box(3.2, .24, 2.2, "#e8564e", 1, 3.8, 0); [a.box(.62, .7, .1, "#7cc6ee", .1 + i * .85, 2.7, .98, lit=True) for i in range(3)]
        a.cyl(.34, 1.3, "#e8564e", 0, 4, -.3).cyl(.36, .3, INK, 0, 5, -.3).cyl(.1, 4.6, "#8a5a36", -2.4, 1.6, 0, n=8).pole((-2.4, 5.8, 0), (-4.6, 3.6, 0), .08, "#8a5a36").pole((-2.4, 6, 0), (1, 4.1, 0), .04, "#5a5470").pole((-4.6, 3.6, 0), (-4.6, 2.2, 0), .04, "#5a5470")
        for i in range(9): a.ball(.36, a.pick(["#7fd0b0", "#5fb898"]), -3.8 + (i % 5) * .5, 1.8 + (i // 5) * .3, a.rnd(-.4, .6), n=9)
        [a.ring(.3, .1, "#ff9d2e", -1 + i * 2.2, 1.1, 1.24) for i in range(3)]; a.flag(-4.3, 1.8, 0, "#ffd23d", 1.8, 1)
    s.pic("trawler", trawler, 26, 0)

    def jetty(a):
        for i in range(13): a.box(1.06, .22, 3, a.pick(["#c48d55", "#b98048", "#d09a62"]), -6.4 + i * 1.08, 1.3, 0)
        for x in (-6, -2, 2, 6):
            for z in (-1.3, 1.5): a.cyl(.22, 3.4, "#8a5a36", x, -1, z, n=10).cyl(.26, .2, "#fffaf0", x, 2.2, z, n=10)
        a.line([(-6, 2.1, 1.6), (-4, 1.8, 1.7), (-2, 2.1, 1.6), (0, 1.8, 1.7), (2, 2.1, 1.6), (4, 1.8, 1.7), (6, 2.1, 1.6)], .07, "#f0dcae").barrel(-4.4, 1.5, -.3, .5, 1.2).crate(3.4, 1.5, -.2, 1.1).crate(4.5, 1.5, .1, .9, "#c48d55", 20).lamp(6.2, -1, 3.2, arm=0, y=1.5)
        a.ball(.3, "#ffffff", -.6, 2, .4, sx=1.5, n=12).ball(.2, "#ffffff", -.2, 2.35, .4).cone(.07, .3, "#ff9f1c", .05, 2.28, .4, n=6).poly([(-1.4, 2.1), (-.7, 1.9), (-.6, 2.15)], .2, "#9fa8bd", 0, 0, .5)                 # a gull
    s.pic("jetty", jetty, 30, -14, 7)

    def hut(c):
        def fn(a):
            a.box(3, .3, 3, "#c48d55", 0, .3, 0); [a.cyl(.13, .5, "#8a5a36", x, 0, z, n=6) for x in (-1.3, 1.3) for z in (-1.2, 1.2)]
            for i in range(7): a.box(.4, 2.6, 2.6, c if i % 2 else "#fffaf0", -1.2 + i * .4, .6, -.1)
            a.gable(2.9, 1.3, 2.7, shade(c, .72), 0, 3.2, -.1, trim="#fffaf0", over=.26).door(0, .6, 1.24, 1.1, 1.9, shade(c, .8), "#fffaf0").ring(.3, .1, "#ffd23d", 0, 3.6, 1.55); [a.box(1.2, .16, .4, "#c48d55", 0, .15 * i, 1.9 - i * .2) for i in range(2)]
        return fn
    s.pic("hut1", hut("#e8564e"), 32, -14).pic("hut2", hut("#4f9fe0"), 32, -14).pic("hut3", hut("#3fb88a"), 32, -14)

    def beach(a):
        a.pole((.2, 0, 0), (-.3, 3.4, 0), .07, "#fffaf0")
        a.push(); prof = [(2, 0), (1.7, .42), (1, .85), (0, 1.05)]
        for i in range(10): t = np.linspace(i / 10, (i + 1) / 10, 3) * math.tau; mesh(a, [(r * math.cos(q), y, r * math.sin(q)) for q in t for r, y in prof], [(4 * u + v, 4 * u + v + 1, 4 * u + v + 4) for u in range(2) for v in range(3)] + [(4 * u + v + 1, 4 * u + v + 5, 4 * u + v + 4) for u in range(2) for v in range(3)], "#fffaf0" if i % 2 else "#ff6b5d", crease=60)
        a.pop(-.34, 2.5, 0, tilt=8).box(2.6, .08, 1.3, "#4f9fe0", 1.8, .02, .7); [a.box(.3, .1, 1.32, "#fffaf0", 1 + i * .8, .02, .7) for i in range(3)]
        a.ball(.46, "#ffffff", -2, .44, .7); [a.ring(.42, .1, c, -2, .44, .74 + i * .1) for i, c in enumerate(("#ff6b5d", "#ffd23d"))]
        for x, h in ((4, 1), (4.8, 1.5), (5.6, 1)): a.cyl(.42, h, "#e8c880", x, 0, .2, n=14).crenels(.9, x, h, .2, .8, "#e8c880", .3, .22, .2)      # a sand castle
        a.box(1, .7, .4, "#e8c880", 4.8, 0, .3).flag(4.8, 1.6, .2, "#ff6b5d", .8, .6).cyl(.26, .42, "#ff6b5d", 6.5, 0, .6, top=.32, n=12).ball(.13, "#ff9d7a", 3, .06, 1.2, sy=.4)
        for i in range(5): t = i / 5 * math.tau + .3; a.cone(.12, .42, "#ff9d5c", 0, 0, 0, 5) if False else a.pole((-3.2, .06, .9), (-3.2 + math.cos(t) * .42, .05, .9 + math.sin(t) * .3), .09, "#ff9d5c")
    s.pic("beach", beach, 34, 0, 8)
    def gear_(a):                                                                    # nets, an anchor, buoys, a rowing boat
        a.poly([(-2, 1.1), (-1.6, 0), (1.4, 0), (2.1, 1.1)], 1.6, "#ffb04a", 0, 0, 0).poly([(-2.1, 1.2), (-2, .9), (2.05, .9), (2.2, 1.2)], 1.7, "#fffaf0").box(.4, .16, 1.5, "#a0713e", -.4, .95, 0).box(.4, .16, 1.5, "#a0713e", .8, .95, 0).pole((-.6, 1.2, .7), (3, .2, 1.3), .06, "#c48d55")
        a.pole((4, .1, .2), (4.2, 2.2, 0), .12, "#5a5470").ring(.24, .08, "#5a5470", 4.2, 2.4, 0).pole((3.7, 1.8, 0), (4.7, 1.9, 0), .09, "#5a5470").line([(3.1, .9, .2), (3.3, .3, .2), (4, .05, .2), (4.8, .3, .2), (5, .9, .2)], .12, "#5a5470")
        for i, c in enumerate(("#ff6b5d", "#ffd23d", "#ffffff", "#4f9fe0")): a.ball(.36, c, -3.4 + (i % 2) * .6 - (i // 2) * .3, .34 + (i // 2) * .5, .2 + i * .1)
    s.pic("gear", gear_, 32, -6, 7)
    s.pic("palm1", lambda a: a.palm(0, 0, 9, .2).grass(.8, .3, .8).rock(.5, "#d9c49a", -1, 0, .3), 27).pic("palm2", lambda a: a.palm(0, 0, 7, .32, "#58c06a").grass(-.8, .3, .7), 28)


def chalet(a, w, h, wall="#c48d55", roof="#8a5a36", floors=1, flowers="#ff6b7a", snow=None):
    d = w * .78; H = h * floors
    a.box(w * .98, 1.5, d, "#cfc8da", 0, 0, 0).stones(-w * .47, w * .47, .05, 1.4, d / 2 + .03, "#cfc8da", 14, .8)
    a.box(w, H, d, wall, 0, 1.5, 0); [a.box(w * 1.004, .08, d * 1.004, shade(wall, .8), 0, 1.6 + i * .42, 0) for i in range(int(H / .42))]
    top = 1.5 + H; R = w * .3
    a.gable(w * 1.14, R * 1.14, d * 1.12, roof, 0, top - .1, 0, trim=shade(roof, .7), over=.24)
    a.poly([(-w * .46, 0), (w * .46, 0), (0, R * .9)], .1, shade(wall, 1.15), 0, top, d * .5 + .02)
    if snow:
        t = .34; W = w * 1.14 * 1.24 / 2
        a.poly([(0, R * 1.14 + t), (-W - .2, t * .7), (-W - .1, -.1), (0, R * 1.14 - .1), (W + .1, -.1), (W + .2, t * .7)][::-1], d * 1.42, snow, 0, top - .06, 0)
        for i in range(9): x = -W + W * 2 * i / 8; a.cone(.1, a.rnd(.3, .7), "#dff2ff", x, top - .5 + R * 1.1 * (1 - abs(x) / W), d * .71, n=6) if i % 2 else None
    else:
        for i in range(8): q = -1 if i % 2 else 1; t = (i // 2 + .6) / 4.4; a.rock(.26, "#cfc8da", q * w * .7 * (1 - t), top + R * 1.18 * t, d * .3 - (i % 3) * d * .26, seed=i)        # stones keep the roof on
    for f in range(floors):                                                            # balconies with flowers
        y = 1.5 + f * h + h * .12
        a.box(w * 1.06, .2, 1.4, shade(wall, .75), 0, y, d / 2 + .6)
        for i in range(11): a.box(w * .055, .9, .1, shade(wall, .92 if i % 2 else .82), -w * .5 + i * w * .1, y + .16, d / 2 + 1.24)
        a.box(w * 1.06, .16, .2, shade(wall, .7), 0, y + 1.06, d / 2 + 1.24)
        if flowers: [a.ball(.24, "#58b35a" if i % 2 else flowers, -w * .48 + i * w * .96 / 14, y + 1.24, d / 2 + 1.3, n=8) for i in range(15)]
        for x in (-w * .3, w * .3): a.window(x, y + 1.0, d / 2 + .06, 1.0, 1.1, "#fffaf0", shutters="#4f9a68")
        a.door(0, y + .2, d / 2 + .05, 1.1, 1.9, shade(wall, .62), "#fffaf0")
    a.window(0, top + R * .22, d / 2 + .16, .8, .8, "#fffaf0").door(-w * .26, 0, d / 2 + .05, 1, 1.4, shade(wall, .6)).window(w * .22, .5, d / 2 + .06, 1, .7)
    a.chimney(w * .26, top + .2, -d * .16, R + .5, .8, "#cfc8da")
    if snow: a.box(1.2, .3, 1.2, snow, w * .26, top + R + .9, -d * .16, r=.12)


def alps(s):
    def far(a):
        q = np.random.default_rng(8)
        for i, x in enumerate(np.linspace(-150, 150, 9)): peak(a, x + q.uniform(-8, 8), -50, q.uniform(34, 46), q.uniform(48, 82) * (.72 + .3 * (i % 2)), "#8fa3d6", "#ffffff", .42, i + 12, rough=.38)
        for i, x in enumerate(np.linspace(-140, 140, 9)): peak(a, x + q.uniform(-8, 8), -28, q.uniform(20, 28), q.uniform(22, 38), "#7f9bc0", "#ffffff", .7, i + 31, rough=.34)
        f = lambda x: 10 + 5 * math.sin(x / 24 + 2) + 2.6 * math.sin(x / 8.4)
        slope(a, f, -154, 154, -12, -2, ["#8fcf97", "#84c490", "#9ada9c"], seed=4); wood(a, f, -152, 152, -11, 120, 5, 10, "pine", ("#5fae84", "#6fbd8e", "#549f78"))
        f2 = lambda x: 5 + 3 * math.sin(x / 17 + 1) + 1.4 * math.sin(x / 6)
        slope(a, f2, -154, 154, 2, -2, ["#a9e08f", "#9bd587", "#b9eb9b"], seed=6); wood(a, f2, -152, 152, 3, 50, 4, 7, "pine", ("#6fbd86", "#7fca90"))
        for i in range(26): x = -146 + i * 11.6 + a.rnd(-2, 2); y = f2(x) - 2.6; a.box(3.6, 2, 3, "#c9925c", x, y, 6).box(3.6, .8, 3.04, "#e6dfe8", x, y - .3, 6).gable(4.4, 1.6, 3.4, "#a0694a", x, y + 2, 6).box(.8, .8, .1, "#5d7fa8", x, y + .9, 7.55, lit=True)
        for x in (-70, 40): y = f2(x) - 2; a.box(2.4, 8, 2.4, "#ffffff", x, y, 7).turned([(1.5, 0), (1.7, .8), (.9, 1.8), (.25, 2.4), (0, 4)], "#d9685e", x, y + 8, 7)
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    s.pic("chalet1", lambda a: (chalet(a, 7.4, 2.9), a.bush(-5, 2.6, .8, "#5cb85a", "#ff8fc0"), a.barrel(4.8, 0, 2.8, .45, 1.1), [a.cyl(.22, 1.4, "#c48d55", 4.9 + (i % 3) * .46, .25 + (i // 3) * .42, .6, rx=90, n=10) for i in range(6)]), 27, -20)
    s.pic("chalet2", lambda a: (chalet(a, 9.4, 2.9, "#d9a066", "#a0523e", 2, "#ffc928"), a.flag(-6.4, 0, 3, "#e8564e", 6, 1.8), a.bush(6.2, 3, .9, "#5cb85a", "#ffffff")), 24, 18)
    def barn(a):
        a.box(6.4, .9, 5, "#cfc8da"); a.box(6.2, 3.2, 4.8, "#a8744a", 0, .9, 0); [a.box(.1, 3.2, 4.84, "#7d5230", -3 + i * .5, .9, 0) for i in range(13)]
        a.saddle(6.8, 2.4, 5.2, "#8a5a36", 0, 4, 0, rows=6, over=.2).box(2.6, 2.6, .2, "#5a3a26", 0, .9, 2.42); [a.ball(.6, a.pick(["#f0cb62", "#e6bb4c", "#f7da80"]), a.rnd(-1, 1), 1.4 + a.rnd(0, 1), 2.4, n=9) for _ in range(12)]
        a.box(1.4, .16, 3.4, "#a0713e", -4.2, 0, 2).wheel(.6, "#8a5a36", -4.2, .6, 3.2, .16, "#c48d55").pole((3.6, 0, 2.8), (3.3, 2.6, 2.5), .07, "#8a5a36")
    s.pic("barn", barn, 28, -20)
    def church(a):
        a.box(6.6, 4.8, 5, "#fffaf0", 2.2, 0, 0).saddle(6.6, 3, 5, "#b9584e", 2.2, 4.8, 0, rows=5).box(6.8, .7, 5.2, "#cfc8da", 2.2, 0, 0); a.windows(-.4, 5, 1.2, 4.4, 2.55, 3, 1, .8, 1.6, .9, "arch", glass="#8fb4f0")
        a.box(3, 10, 3, "#fffaf0", -2.6, 0, .4).box(3.3, .3, 3.3, "#e0c9a8", -2.6, 6.6, .4).box(3.4, .4, 3.4, "#e0c9a8", -2.6, 9.8, .4).box(1, 1.5, .2, "#5d5a86", -2.6, 7.7, 1.92).cyl(.5, .2, "#5d5a86", -2.6, 9.2, 1.92, rx=90)
        a.turned([(1.9, 0), (1.7, .5), (2.1, 1.4), (1.5, 2.6), (.5, 3.4), (.36, 4), (.7, 4.5), (.3, 5.1), (0, 6.4)], "#4fa088", -2.6, 10.2, .4).ball(.2, "#ffd23d", -2.6, 16.6, .4).door(-2.6, 0, 1.95, 1.2, 2, "#8a5a36", arch=True).cyl(.8, .2, "#ffffff", -2.6, 5, 1.95, rx=90).box(.1, .6, .3, INK, -2.6, 5, 2).box(.4, .1, .3, INK, -2.45, 5, 2)
        a.fence(5.4, 3, 3.6, gap=.6, h=.8)
    s.pic("church", church, 28, -18)
    def cow(c1, c2):
        def fn(a):
            a.ball(1, c1, 0, 1.5, 0, sx=1.5, sy=.86, sz=.8).box(.9, .7, .8, c1, 1.7, 1.9, .1, r=.25).box(.5, .42, .7, "#ffc9b8", 2.1, 1.8, .14, r=.15).ball(.07, INK, 1.8, 2.42, .52, n=6).ball(.06, INK, 2.36, 2.1, .4, n=6)
            for x in (-.95, -.6, .75, 1.05): a.cyl(.16, 1, c1, x, .1, .36 if x in (-.95, .75) else -.36, n=8).cyl(.18, .24, INK, x, 0, .36 if x in (-.95, .75) else -.36, n=8)
            for x, y, r in ((-.5, 1.9, .5), (.5, 1.4, .42), (-1.1, 1.3, .3)): a.ball(r, c2, x, y, .5, sz=.72, sy=.8)
            a.pole((1.5, 2.6, -.2), (1.4, 3, -.3), .07, "#fff3dc").pole((1.6, 2.6, .4), (1.55, 3, .5), .07, "#fff3dc").ball(.2, c2, 1.3, 2.5, .4, sx=1.4, sy=.6).ball(.2, "#ffc928", 1.3, 1.1, .3).box(.3, .12, .9, "#e8564e", 1.24, 1.4, 0).line([(-1.4, 1.9, 0), (-1.8, 1.5, 0), (-1.8, .8, 0)], .06, c1).ball(.13, c2, -1.8, .7, 0).ball(.26, "#ffb9b0", -.4, .72, .2)
        return fn
    s.pic("cow1", cow("#fffaf0", "#8a5a46"), 34, -12).pic("cow2", cow("#c98a5c", "#fff3dc"), 34, 14)
    def pylon(a):
        for q in (-1, 1): a.pole((q * 1.6, 0, 0), (q * .5, 14, 0), .2, "#8a93ad")
        for i in range(6): y = 1.5 + i * 2.1; w = 1.6 - 1.1 * y / 14; a.pole((-w, y, 0), (w * .85, y + 2, 0), .1, "#a3abc2").pole((w, y, 0), (-w * .85, y + 2, 0), .1, "#a3abc2")
        a.box(6.4, .5, .7, "#8a93ad", 0, 13.6, 0).box(3.6, .5, 2, "#b9b3c4", 0, 0, 0); [a.cyl(.42, .3, "#5a5470", q * 2.6 + d, 14.3, 0, rx=90) for q in (-1, 1) for d in (-.5, .5)]
    s.pic("pylon", pylon, 17)
    def cabin(c):
        def fn(a):
            a.pole((0, 0, 0), (0, -2.4, 0), .12, "#5a5470").cyl(.34, .3, "#5a5470", -.4, .1, 0, rx=90).cyl(.34, .3, "#5a5470", .4, .1, 0, rx=90)
            a.box(4, 3, 2.4, c, 0, -5.4, 0, r=.5).box(4.2, .3, 2.6, "#fffaf0", 0, -2.6, 0, r=.1).box(4.06, .3, 2.46, "#fffaf0", 0, -4.5, 0)
            for i in range(3): a.box(1, 1.1, .1, "#cfeaff", -1.24 + i * 1.24, -4, 1.2, lit=True, r=.1)
        return fn
    for i, c in enumerate(("#e8564e", "#ffc02e", "#4f86dc")): s.pic(f"cabin{i + 1}", cabin(c), 22)
    s.pic("woodpile", lambda a: ([a.cyl(.3, 2.2, "#a0713e", -1.5 + (i % 6) * .6 + (i // 6 % 2) * .3, .3 + (i // 6) * .5, 0, rx=90, n=12).cyl(.24, 2.26, "#f0d0a0", -1.5 + (i % 6) * .6 + (i // 6 % 2) * .3, .3 + (i // 6) * .5, 0, rx=90, n=12) for i in range(17)], a.saddle(4.6, .8, 2.6, "#8a5a36", 0, 2.1, 0, rows=3), a.box(.16, 2.2, .16, "#8a5a36", -2.1, 0, 1), a.box(.16, 2.2, .16, "#8a5a36", 2.1, 0, 1), a.cyl(.6, .8, "#a0713e", 3.4, 0, .3), a.pole((3.4, .7, .3), (4.4, 1.7, .3), .07, "#c48d55"), a.box(.5, .36, .1, "#c9ced9", 3.4, .74, .3)), 32, -12)
    s.pic("rocks", lambda a: (a.rock(1.3, "#b9b3c4", 0, 0, 0, seed=1), a.rock(.8, "#a59cb5", 1.4, 0, .5, seed=2), a.rock(.5, "#c9c3d3", -1.3, 0, .7, seed=3), [a.flower(-1.9 + i * .5, 1, .5 + .2 * (i % 2), "#ffffff", "#ffd23d") for i in range(3)], a.grass(2.3, .7, .6), a.flower(2, 1, .6, "#6f8fff", "#ffffff"), a.grass(-.3, 1.2, .5)), 34)
    s.pic("sign", lambda a: (a.box(.24, 3.4, .24, "#a0713e"), a.poly([(-1.5, 0), (1, 0), (1.5, .32), (1, .64), (-1.5, .64)], .16, "#ffd23d", .1, 2.4, .16), a.poly([(1.5, 0), (-1, 0), (-1.5, .32), (-1, .64), (1.5, .64)][::-1], .16, "#e8564e", -.1, 1.5, .16), a.grass(.4, .2, .5), a.flower(-.4, .3, .6, "#ff8fc0")), 34)
    s.pic("pine1", lambda a: a.pine(0, 0, 9, "#3f9f68"), 26).pic("pine2", lambda a: a.pine(0, 0, 7.4, "#54b078"), 28)
    s.pic("fence", lambda a: ([a.box(.26, 1.5, .26, "#a0713e", -4 + i * 2.66, 0, 0, rz=a.rnd(-4, 4)) for i in range(4)], [a.box(8.6, .2, .14, "#c48d55", 0, y, .16, rz=a.rnd(-1.4, 1.4)) for y in (.45, 1)], a.grass(-2, .3, .5), a.flower(1, .3, .6, "#ffffff"), a.grass(2.6, .3, .6)), 30)


def snow(s):
    W = "#ffffff"
    def far(a):
        q = np.random.default_rng(18)
        for i, x in enumerate(np.linspace(-150, 150, 10)): peak(a, x + q.uniform(-8, 8), -50, q.uniform(30, 44), q.uniform(40, 70), "#86a6dc", W, .56, i + 52, rough=.36)
        for i, x in enumerate(np.linspace(-140, 140, 10)): peak(a, x + q.uniform(-6, 6), -28, q.uniform(18, 26), q.uniform(18, 32), "#9dbbe6", W, .66, i + 71, rough=.32)
        f = lambda x: 9 + 4 * math.sin(x / 24 + 5) + 2.4 * math.sin(x / 8.4); slope(a, f, -154, 154, -12, -2, ["#e3f0fc", "#d6e8f8", "#f0f8ff"], seed=4); wood(a, f, -152, 152, -11, 130, 5, 10, "pine", ("#5f9f98", "#6fb0a4", "#53908c"), snow=W)
        f2 = lambda x: 4.6 + 2.6 * math.sin(x / 17 + 3) + 1.4 * math.sin(x / 6); slope(a, f2, -154, 154, 2, -2, ["#f4faff", "#e9f4fd", "#ffffff"], seed=6); wood(a, f2, -152, 152, 3, 56, 4, 7, "pine", ("#5fa594", "#6fb5a0"), snow=W)
        for i in range(20): x = -146 + i * 15.2 + a.rnd(-3, 3); y = f2(x) - 2.6; a.box(3.6, 2, 3, "#b57d46", x, y, 6).gable(4.4, 1.7, 3.4, W, x, y + 2, 6).box(.9, .9, .1, "#ffdf7a", x, y + .7, 7.55, lit=True)
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    s.pic("lodge", lambda a: (chalet(a, 9, 2.8, "#b5743f", "#8a4a36", 2, None, W), a.lamp(-6.6, 3, 3.6, arm=0), a.pine(6.6, 1, 5, "#3f9f78", W), [a.box(.16, 3, .1, c, 4.9 + i * .34, .2, 4, rz=-8) for i, c in enumerate(("#e8564e", "#4f86dc", "#ffc928"))]), 25, -18)
    def cabin(a):
        for i in range(8):
            c = a.pick(["#b57d46", "#a56d3a", "#c08a52"]); a.cyl(.24, 6.4, c, 0, .3 + i * .44, 2.2, rz=90, n=10).cyl(.24, 4.6, shade(c, .85), 2.9, .5 + i * .44, 0, rx=90, n=10)
            for q in (-1, 1): a.cyl(.17, .06, "#f0d0a0", q * 3.22, .3 + i * .44, 2.2, rz=90, n=10)
        a.box(5.8, 3.6, 4, "#9a6434", 0, 0, 0).gable(7, 2.5, 5, "#8a4a36", 0, 3.6, 0, over=.1); a.poly([(0, 2.9), (-4.2, .3), (-4.1, -.2), (0, 2.4), (4.1, -.2), (4.2, .3)][::-1], 5.9, W, 0, 3.6, 0)
        a.door(-1.4, 0, 2.5, 1.2, 2.2, "#e8564e", "#fffaf0").ring(.3, .1, "#3f9f68", -1.4, 1.6, 2.72).window(1.4, 1.2, 2.5, 1.4, 1.2, sill="#ffffff").window(0, 4.2, 2.56, .8, .8).chimney(1.9, 4.4, -.6, 2.2, .9, "#cfc8da", W)
        for i in range(12): x = -3.9 + i * .72; a.ball(.13, ["#ff6b5d", "#ffd23d", "#5fd08a", "#6fb0ff"][i % 4], x, 3.7 + 2.55 * (1 - abs(x) / 4.1), 2.92, lit=True, glow=["#ff8f7a", "#ffe07a", "#8ff0b0", "#9fd0ff"][i % 4], n=8)
        for x, r in ((-3.6, 1), (3.8, 1.3), (2, .7)): a.ball(r, W, x, 0, 2.8, sx=1.5, sy=.5)
        [a.cyl(.22, 1.2, "#c48d55", -3.6 + (i % 3) * .46, .7 + (i // 3) * .42, 2.8, rx=90, n=9) for i in range(5)]
    s.pic("cabin", cabin, 29, -18)
    def igloo(a):
        a.dome(3, "#eaf6ff", 0, 0, 0, .92)
        for j in range(1, 5): y = 3 * .92 * math.sin(j * .31); a.ring(3.01 * math.cos(j * .31), .05, "#a9cdea", 0, y, 0, flat=True)
        for j in range(5):
            for i in range(9): t = -1.5 + i * .36 + (j % 2) * .18; e0, e1 = j * .31, (j + 1) * .31; a.pole((3.01 * math.cos(e0) * math.sin(t), 2.77 * math.sin(e0), 3.01 * math.cos(e0) * math.cos(t)), (3.01 * math.cos(e1) * math.sin(t), 2.77 * math.sin(e1), 3.01 * math.cos(e1) * math.cos(t)), .035, "#a9cdea")
        a.cyl(1.25, 2, "#dff0fd", 0, .2, 3, rx=90, n=20).cyl(.9, 2.06, "#5a7fb0", 0, .2, 3, rx=90, n=20, lit=True); [a.ball(.4, W, x, .1, 4 + .1 * x, sx=1.6, sy=.6) for x in (-2, 1.9)]
        a.flag(1.2, 2.5, -.6, "#ff6b5d", 2, 1.3)
    s.pic("igloo", igloo, 32, -16, 8)
    def snowman(a):
        a.ball(1.1, W, 0, .95, 0).ball(.8, W, 0, 2.4, 0).ball(.56, W, 0, 3.45, 0).cone(.12, .8, "#ff8a2a", 0, 0, 0, 8) if False else a.ball(1.1, W, 0, .95, 0).ball(.8, W, 0, 2.4, 0).ball(.56, W, 0, 3.45, 0)
        a.pole((0, 3.4, .5), (.1, 3.36, 1.2), .1, "#ff8a2a"); [a.ball(.07, INK, q * .2, 3.62, .5, n=6) for q in (-1, 1)]; [a.ball(.09, INK, 0, 2 + i * .34, .78, n=6) for i in range(3)]
        a.ring(.56, .16, "#e8564e", 0, 3, 0, flat=True).box(.3, .9, .16, "#e8564e", .4, 2.2, .62, rz=-8).cyl(.72, .12, "#3a3a52", 0, 3.86, 0).cyl(.46, .8, "#3a3a52", 0, 3.9, 0).cyl(.48, .16, "#e8564e", 0, 4, 0)
        a.line([(.7, 2.5, 0), (1.4, 3, .1), (1.8, 3.6, .1)], .06, "#8a5a36").line([(-.7, 2.5, 0), (-1.4, 2.8, .1), (-1.9, 2.6, .1)], .06, "#8a5a36").pole((1.4, 3, .1), (1.7, 3, .2), .04, "#8a5a36")
        a.ball(.8, W, -1.2, .1, .4, sx=1.5, sy=.5).ball(.6, W, 1.3, .1, .5, sx=1.5, sy=.5)
    s.pic("snowman", snowman, 34)
    def sled(a):
        for z in (-.55, .55): a.line([(-1.9, .15, z), (1.5, .15, z), (2.1, .4, z), (2.2, .9, z)], .09, "#e8564e"); [a.cyl(.06, .5, "#e8564e", x, .15, z, n=6) for x in (-1.3, 0, 1.2)]
        [a.box(3.6, .12, .3, "#d9a066", 0, .64, -.6 + i * .4) for i in range(4)]
        for x, w, h, c, r in ((-1, 1, .9, "#4f86dc", "#ffd23d"), (.2, .9, 1.2, "#e8564e", "#ffffff"), (1.1, .7, .7, "#3fb87a", "#ffd23d"), (-.6, .7, .6, "#ff8fc0", "#ffffff")): y = .78 if (x, w) != (-.6, .7) else 1.68; a.box(w, h, w, c, x, y, 0, r=.05).box(w * .2, h * 1.02, w * 1.03, r, x, y, 0).ball(.13, r, x - .1, y + h + .06, 0, n=8).ball(.13, r, x + .1, y + h + .06, 0, n=8)
        a.line([(2.1, .7, 0), (3, .3, .3), (3.8, .1, .3)], .05, "#a0713e")
    s.pic("sled", sled, 34, -14)
    s.pic("pine1", lambda a: a.pine(0, 0, 9, "#3f9478", W).ball(1.4, W, 0, 0, .3, sx=1.4, sy=.3), 26).pic("pine2", lambda a: a.pine(0, 0, 6.6, "#4fa688", W).ball(1, W, 0, 0, .3, sx=1.4, sy=.3), 28)
    def tree(a):                                                                     # a pine with lights and a star
        a.pine(0, 0, 8.4, "#2f9464", None); [a.ball(.17, c, math.sin(t) * r, y, math.cos(t) * r + .1, lit=True, glow=g, n=8) for i in range(34) for c, g in [((["#ff6b5d", "#ffd23d", "#6fb0ff", "#ff9fd0"][i % 4]), (["#ff8f7a", "#ffe07a", "#9fd0ff", "#ffb0dc"][i % 4]))] for y in [1.2 + i * .19] for r in [2.35 * (1 - (y - .8) / 8) + .05] for t in [math.sin(i * 1.9) * 1.3]]
        a.poly([(math.sin(i * math.pi / 5) * (.7 if i % 2 == 0 else .3), math.cos(i * math.pi / 5) * (.7 if i % 2 == 0 else .3)) for i in range(10)][::-1], .2, "#ffd23d", 0, 8.7, .1, lit=True)
        for x, c in ((-1.5, "#4f86dc"), (1.4, "#e8564e"), (.5, "#ffc928")): a.box(.9, .7, .8, c, x, 0, 1.6).box(.18, .72, .83, W, x, 0, 1.6)
    s.pic("tree", tree, 30)
    def iceblocks(a): [a.box(1.2, .9, 1.1, c, x, y, 0, r=.12) for x, y, c in ((-1.3, 0, "#bfe4fa"), (0, 0, "#d3eefc"), (1.3, 0, "#bfe4fa"), (-.65, .9, "#d3eefc"), (.7, .9, "#c8e9fb"), (0, 1.8, "#dff4ff"))]; a.ball(.8, W, -1.8, 0, .5, sx=1.5, sy=.5).ball(.6, W, 1.9, 0, .5, sx=1.5, sy=.5).pole((2.5, 0, .4), (2.2, 2, .2), .06, "#a0713e").box(.7, .5, .14, "#8a93ad", 2.52, 0, .42)
    s.pic("ice", iceblocks, 32, -14)
    s.pic("drift", lambda a: ([a.ball(r, c, x, 0, z, sx=1.8, sy=.62) for x, z, r, c in ((-2.6, 0, 1, W), (-.6, .3, 1.3, "#f2f9ff"), (1.7, 0, 1.1, W), (3.4, .3, .7, "#f2f9ff"))], a.rock(.6, "#a9b4d0", .7, .2, 1.1, seed=4)), 30)


def ruins(s):
    M, M2, M3 = "#fff4dc", "#ead9b6", "#cdb88e"
    def column(a, x, y, z, h, r=.62, cap=True, broken=False):
        a.box(r * 2.9, .3, r * 2.9, M2, x, y, z).cyl(r * 1.24, .26, M, x, y + .3, z)
        n = 14; t = [i / n * math.tau for i in range(n)]
        prof = [(r, 0), (r * 1.03, h * .3), (r * .84, h)]
        a.turned([(0, 0)] + prof + [(0, h)], M, x, y + .5, z, 20)
        for q in np.linspace(-1.25, 1.25, 6): a.add(tube([(x + math.sin(q) * R * 1.0, y + .5 + H, z + math.cos(q) * R * 1.0) for R, H in prof], r * .07, 5), M3)       # the flutes
        if broken: a.rock(r * .95, M2, x, y + .3 + h, z, 1, .6, 1, int(x * 7 + z) % 97)
        if cap: a.cyl(r * .9, .3, M2, x, y + .5 + h, z, top=r * 1.36).box(r * 2.9, .34, r * 2.9, M, x, y + .8 + h, z)
    def temple(a):
        for i in range(3): a.box(20 - i * 1.3, .55, 11 - i * 1.3, M if i % 2 else M2, 0, i * .55, 0)
        [a.box(.08, .5, .1, M3, -9.6 + i * 1.6, .02, 5.52) for i in range(13)]
        for i in range(6): column(a, -7.2 + i * 2.9, 1.65, -3.2, 6.6)
        a.box(9, 6.6, 4, M3, -2, 1.65, -1.4).box(1.9, 4.6, .2, "#7a6650", -2.4, 1.65, .66)
        for i in range(6): column(a, -7.2 + i * 2.9, 1.65, 3.6, 6.6 if i < 5 else 3.6, cap=i < 5, broken=i == 5)
        a.box(15, 1.05, 9.4, M, -1.4, 9.3, 0).box(15.4, .24, 9.8, M2, -1.4, 10.3, 0)                               # architrave, frieze and cornice
        for i in range(11): [a.box(.13, .72, .2, M3, -8.2 + i * 1.36 + k * .24, 9.5, 4.76) for k in range(3)]
        a.poly([(-7.9, 0), (6.2, 0), (4.6, .9), (3.4, .8), (.4, 2.6), (-1, 3)], 9, M, -1.2, 10.5, 0).poly([(-6, .3), (3.6, .3), (.2, 2), (-1, 2.3)], .2, "#e0b58c", -1.2, 10.5, 4.5).ball(.6, M, -2.2, 11.5, 4.7, sz=.4)
        a.box(4.4, 1, 1.5, M, 8.4, 1.1, 5, rz=18, ry=20).cyl(.62, 1.6, M2, 10, .6, 6.4, rz=90).cyl(.62, 1.4, M, 11.6, .6, 5.6, rx=70)
        for x in (-9.4, -5, 1.6, 6.4): a.grass(x, 5.8, .8, "#8fb04f")
        a.bush(-10.4, 5, .8, "#8db85a").line([(-7.8, 9.4, 4.9), (-7.9, 7.6, 4.6), (-7.6, 6, 4.5), (-7.8, 4.6, 4.5)], .1, "#6fa04f"); [a.ball(.2, "#7fb558", -7.8 + a.rnd(-.3, .3), 4.6 + i * .5, 4.6, n=7) for i in range(11)]
    s.pic("temple", temple, 25, -14, 6)
    def far(a):
        q = np.random.default_rng(28)
        for i, x in enumerate(np.linspace(-150, 150, 11)): peak(a, x + q.uniform(-7, 7), -44, q.uniform(26, 38), q.uniform(22, 40), "#c9b8b4", "", 2, i + 92, rough=.24, shades=(1, .93, 1.12))
        f = lambda x: 9 + 5 * math.sin(x / 26 + 2) + 2 * math.sin(x / 9) + 9 * math.exp(-((x + 52) / 15) ** 2)
        slope(a, f, -154, 154, -12, -2, ["#d3cf96", "#c9c58c", "#ded9a4"], seed=4)
        wood(a, f, -152, 152, -11, 80, 5, 9, "tall tall round", ("#8fae6a", "#7f9f62", "#a0b872"), gap=(-66, -38))
        y = f(-52) - .6; a.box(20, 1.2, 9, M2, -52, y, -12); a.box(12, 4.4, 5, M3, -52, y + 1, -13)                    # an acropolis
        for i in range(8): a.cyl(.5, 4.6, M, -60.6 + i * 2.46, y + 1.2, -9, n=8)
        a.box(19, .9, 7, M, -52, y + 5.8, -11.4).gable(19, 2.8, 7, M2, -52, y + 6.7, -11.4, over=.02)
        f2 = lambda x: 4.6 + 2.6 * math.sin(x / 17 + 2) + 1.4 * math.sin(x / 6); slope(a, f2, -154, 154, 2, -2, ["#dbd98e", "#cfd084", "#e6e49c"], seed=6); wood(a, f2, -152, 152, 3, 66, 4, 7.5, "tall round", ("#9ab864", "#88aa5c", "#acc470"))
        for i in range(12):                                                        # an aqueduct on two storeys
            x = 8 + i * 8.4; y0 = f2(x) - 4
            a.box(1.7, 15 - y0, 2, M2, x, y0, 0)
            if i < 11: a.poly([(-3.4, 0), (-3.4, 5)] + [(3.4, 5), (3.4, 0)] + [(math.cos(t) * 3.4, math.sin(t) * 3.4) for t in np.linspace(0, math.pi, 13)][1:-1], 2.1, M, x + 4.2, 10.4, 0).box(8.4, .7, 2.3, M2, x + 4.2, 14.9, 0); [a.box(.7, 2.4, 1.6, M2, x + 1.4 + k * 2.8, 15.6, 0) for k in range(3)]
        a.box(94, .9, 2.4, M, 54, 17.9, 0)
        for i in range(12): x = -146 + i * 12.6; [cottage(a, x + k * 3.6, f2(x) - 2.6 + (k % 2) * .6, 7 + k, 3, 2, "#fff3dc", a.pick(["#e0906a", "#d9805a"]), k) for k in range(2)]
    s.pic("far", far, 13.6, 0, 3, crop=(-150, 150))
    s.pic("columns", lambda a: (column(a, -4.6, 0, 0, 6.2, .8), column(a, 0, 0, 0, 6.2, .8), column(a, 4.6, 0, .4, 3.2, .8, False, True), a.box(7, 1.1, 2.2, M, -2.3, 7.4, 0), a.box(7.3, .3, 2.5, M2, -2.3, 8.5, 0), [a.box(.13, .7, .1, M3, -5.4 + i * .9, 7.6, 1.14) for i in range(8)], a.box(2.6, .8, 1.6, M2, 2.4, 0, 1.6, rz=12, ry=20), a.grass(-2.4, 1, .8, "#8fb04f"), a.grass(5.8, 1, .7, "#9aba58"), a.bush(-6.6, .6, .7, "#8db85a")), 29, -12)
    s.pic("drums", lambda a: ([a.cyl(.9, 1.5, M if i % 2 else M2, -3 + i * 1.95, .9, .2 * math.sin(i * 2), rz=90, n=20) or a for i in range(4)], [a.cyl(.4, 1.54, M3, -3 + i * 1.95, .9, .2 * math.sin(i * 2), rz=90, n=14) for i in range(4)], [a.cyl(.92, .12, M3, -3.7 + i * 1.95, .9, .2 * math.sin(i * 2), rz=90, n=20) for i in range(4)], a.box(1.6, .6, 1.6, M, 4.8, .3, .4, rz=24), a.cyl(.8, .4, M2, 5.6, .5, .6, rz=64), a.grass(-1.2, 1.1, .6, "#8fb04f"), a.grass(3.2, 1, .7, "#9aba58"), a.flower(-4.4, .8, .6, "#ff8f7a")), 32, -10)
    def arch(a):
        for q in (-1, 1): a.box(2.2, 7, 2.6, M, q * 3.4, 0, 0).box(2.5, .6, 2.9, M2, q * 3.4, 0, 0).box(2.5, .5, 2.9, M2, q * 3.4, 4.4, 0); a.stones(q * 3.4 - 1.1, q * 3.4 + 1.1, .6, 6.8, 1.33, M, 9, .9, .5)
        for i in range(9): t = math.pi * (i + .5) / 9; a.box(1.1, 1.25, 2.7, M if i % 2 else M2, math.cos(t) * 2.9, 4.9 + math.sin(t) * 2.9 - .6, 0, rz=math.degrees(t) - 90)
        a.poly([(-4.5, 0), (4.5, 0), (4.5, 2.1), (2.6, 1.7), (2, 2.4), (-4.5, 2.4)], 2.5, M, 0, 7.6, 0).box(9.3, .4, 3, M2, 0, 7.4, 0)
        for i in range(5): a.cyl(.4, .1, M3, -3.4 + i * 1.7, 8.8, 1.26, rx=90)
        a.rock(.8, M2, 5.4, 0, 1, seed=3).rock(.5, M, 4.6, 0, 1.6, seed=5).grass(-5, .8, .8, "#8fb04f").line([(-4.2, 9.6, 1.3), (-4.4, 7.6, 1.5), (-4, 5.6, 1.4), (-4.3, 3.4, 1.4)], .1, "#6fa04f"); [a.ball(.24, "#7fb558", -4.2 + a.rnd(-.4, .4), 3.6 + i * .5, 1.5, n=7) for i in range(12)]
    s.pic("arch", arch, 27, -16)
    def amphora(a, x, z, h, c, tilt=0):
        a.push(); a.turned([(0, 0), (h * .1, 0), (h * .12, h * .06), (h * .3, h * .45), (h * .29, h * .62), (h * .1, h * .8), (h * .1, h * .92), (h * .16, h), (0, h)], c)
        a.cyl(h * .305, h * .06, "#4a3a46", 0, h * .5, 0, n=24).cyl(h * .27, h * .04, "#4a3a46", 0, h * .38, 0, n=24, top=h * .285)
        for q in (-1, 1): a.line([(q * h * .1, h * .88, 0), (q * h * .27, h * .86, 0), (q * h * .28, h * .66, 0)], h * .03, c)
        a.pop(x, 0, z, tilt=tilt)
    s.pic("jars", lambda a: (amphora(a, -1.4, 0, 2.6, "#e08a5a"), amphora(a, 0, .4, 1.9, "#d97b4c"), amphora(a, 1.5, -.1, 2.3, "#eba06c"), a.box(4.6, .3, 1.6, M2, 0, -.02, -.4), amphora(a, 3.2, .7, 1.7, "#d97b4c", 78), a.grass(2.4, .8, .5, "#8fb04f"), a.ball(.2, "#d97b4c", 3.6, .1, 1.1)), 34)
    def dig(a):                                                                     # somebody is digging here
        a.gable(4.4, 2.6, 4, "#f5e3bc", 0, 0, 0, trim="#e0c48c", over=.05).poly([(-.9, 0), (.9, 0), (0, 2)], .1, "#7a6650", 0, 0, 2.14).pole((-2.3, 0, 2.2), (-3.2, 0, 2.8), .05, "#8a5a36").flag(0, 2.5, 0, "#4f9fe0", 1.2, 1)
        a.box(2.4, .16, 1.2, "#c48d55", 4, 1.2, .4); [a.pole((4 + q * 1, 0, .4), (4 + q * 1, 1.2, .4), .08, "#8a5a36") for q in (-1, 1)]; a.box(.9, .06, .7, "#fffaf0", 3.6, 1.36, .5, ry=10).cyl(.2, .4, "#4f9fe0", 4.7, 1.36, .4).crate(6, 0, .6, 1).pole((6.8, 0, .8), (7.2, 2.2, .3), .06, "#a0713e").box(.5, .6, .1, "#8a93ad", 6.8, -.05, .8)
        a.ball(1.2, "#d9b27a", -4.4, 0, 1, sx=1.4, sy=.6).pole((-4.2, .4, 1.2), (-3.6, 2.2, .8), .06, "#a0713e")
        for i in range(4): x = -5.6 + i * 1.1; a.box(.1, .7, .1, "#e8564e", x, 0, 2.6)
        a.line([(-5.6, .6, 2.6), (-2.3, .6, 2.6)], .03, "#fffaf0")
    s.pic("dig", dig, 32, -12)
    def lion(a):                                                                     # a stone lion on a plinth
        a.box(4.4, 1.3, 2.2, M2, 0, 0, 0).box(4.7, .26, 2.5, M, 0, 1.3, 0).box(4.7, .26, 2.5, M, 0, 0, 0)
        a.ball(.95, M, -.5, 2.5, 0, sx=1.5, sy=.85, sz=.8).cyl(.3, 1.5, M, 1, 1.5, .5, n=10).cyl(.3, 1.5, M, 1, 1.5, -.5, n=10).ball(.34, M, 1.3, 1.72, .5, sx=1.5, sy=.6).ball(.7, M, -1.4, 2.1, .4, sy=.9).ball(.34, M, -.7, 1.72, .7, sx=1.6, sy=.6)
        a.ball(1.05, M2, 1.1, 3.4, 0, sz=.9); [a.ball(.36, M3 if i % 2 else M2, 1.1 + math.cos(t) * .92, 3.4 + math.sin(t) * .92, .2, n=9) for i in range(11) for t in [i / 11 * math.tau]]
        a.ball(.68, M, 1.5, 3.4, .35).ball(.34, M, 1.95, 3.2, .5, sx=1.2, sy=.8).ball(.12, "#7a6650", 2.26, 3.34, .56, n=6).ball(.08, "#7a6650", 1.86, 3.66, .86, n=6).line([(-1.9, 2.2, 0), (-2.6, 2, .2), (-2.8, 2.8, .2)], .12, M).ball(.24, M2, -2.8, 3, .2)
    s.pic("lion", lion, 32, -10)
    s.pic("cypress1", lambda a: (a.cyl(.3, 1.2, "#8a6a4a"), a.ball(1.15, "#6f9f56", 0, 4.6, 0, sy=3.4), [a.ball(.5, a.pick(["#7fb060", "#8fbf6a", "#639250"]), a.rnd(-.6, .6) * (1 - i / 16), 1.8 + i * .5, .75 * (1 - i / 15), sy=1.5, n=8) for i in range(13)]), 28)
    s.pic("olive", lambda a: (a.turned([(0, 0), (.8, 0), (.45, .5), (.36, 1.6), (0, 1.7)], "#a08a6a"), a.pole((0, 1.4, 0), (-1.1, 2.8, 0), .2, "#a08a6a"), a.pole((0, 1.4, 0), (1.2, 2.7, .1), .2, "#a08a6a"), a.leaves(-1.2, 3.4, 0, 1.2, "#a5bd7a", 6, .8, "#6f7a4a"), a.leaves(1.3, 3.3, .1, 1.2, "#98b270", 6, .8, "#6f7a4a"), a.leaves(0, 4.1, 0, 1.3, "#b0c686", 6, .8, "#6f7a4a")), 30)
    s.pic("wall", lambda a: ([a.box(1.3, .62, 1, a.pick([M, M2, "#f5e6c6"]), -4 + i * 1.34 + (j % 2) * .5, j * .62, 0, r=.05) for j in range(3) for i in range(7 - j * (2 if j else 0))], a.grass(-1, .8, .6, "#8fb04f"), a.grass(3.8, .7, .7, "#9aba58"), a.flower(1.6, .8, .6, "#ff8f7a"), a.rock(.4, M2, 5.4, 0, .4, seed=8)), 30)


SHEETS = {"castle": castle, "harbour": harbour, "alps": alps, "snow": snow, "ruins": ruins}
