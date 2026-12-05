# The cartoon sprites behind the field (trees, a bush, clouds), rendered with AssetForge (toon shading and
# an ink outline) and packed into one 1024 x 1024 sheet. See tools/scenery/README.md.
#
#   python3 tools/scenery/sprites.py PATH/TO/assetforge src/assets
#
# Writes scenery.webp and prints the pixel box of every sprite (SPRITES in src/host/scenery.js).
import sys, json
TOOL, OUT = sys.argv[1], sys.argv[2]
sys.path.insert(0, TOOL)
import numpy as np
import forge3d as G
from forge3d import Model, cylinder, cone, sphere, rounded_box
from PIL import Image

TOON = dict(space="world", key=(-0.45, 0.55, 0.7), key_col=(1, 1, 1), key_int=0.75, fill=(0.6, 0.3, 0.5),
            fill_col=(1, 1, 1), fill_int=0.0, sky=(1, 1, 1), ground=(0.82, 0.82, 0.9), amb=0.55, rim=0.0, extra=(),
            glow=0.0, fog_col=(0.8, 0.9, 1), bg=None, shadow_soft=1.0)


def pine(color="#3fae6e", h=7.0):
    m = Model("pine")
    m.mat("trunk", "#8a5a36", rough=1)
    m.mat("leaf", color, rough=1)
    m.add(cylinder(0.35, 1.6, 10).move(0, 0.8, 0), "trunk")
    for i, (r, y, hh) in enumerate(((2.3, 1.2, 3.0), (1.85, 2.9, 2.7), (1.35, 4.5, 2.4))):
        m.add(cone(r, hh, 18).move(0, y + hh / 2, 0), "leaf")
    return m


def lolly(color="#7fd35b", n=4, seed=0):
    """a round cartoon tree: a few puffs on a stick"""
    r = np.random.default_rng(seed)
    m = Model("lolly")
    m.mat("trunk", "#8a5a36", rough=1)
    m.mat("leaf", color, rough=1)
    m.add(cylinder(0.3, 3.0, 10, r_top=0.22).move(0, 1.5, 0), "trunk")
    m.add(sphere(1.9, 24, 16).move(0, 4.4, 0), "leaf")
    for k in range(n):
        a = k / n * 2 * np.pi + r.uniform(-0.3, 0.3)
        m.add(sphere(r.uniform(1.0, 1.4), 20, 14).move(np.cos(a) * 1.5, 4.2 + np.sin(a) * 1.1, 0.4), "leaf")
    return m


def poplar(color="#9ad66a"):
    m = Model("poplar")
    m.mat("trunk", "#8a5a36", rough=1)
    m.mat("leaf", color, rough=1)
    m.add(cylinder(0.28, 1.6, 10).move(0, 0.8, 0), "trunk")
    m.add(sphere(1.3, 24, 16).scale(1, 2.6, 1).move(0, 4.4, 0), "leaf")
    return m


def bush(color="#5cc46a"):
    m = Model("bush")
    m.mat("leaf", color, rough=1)
    for x, y, rr in ((-1.1, 0.8, 1.0), (0.0, 1.1, 1.35), (1.1, 0.8, 1.0)):
        m.add(sphere(rr, 20, 14).move(x, y, 0), "leaf")
    return m


def cloud(seed, n=6):
    """a fluffy cartoon cloud: a flat-bottomed row of puffs with a couple of big ones on top"""
    r = np.random.default_rng(seed)
    m = Model("cloud")
    m.mat("puff", "#ffffff", rough=1)
    half = n * 0.85
    for i in range(n):
        x = -half + 2 * half * (i + r.uniform(0.2, 0.8)) / n
        rr = r.uniform(0.9, 1.3) + (1 - abs(x) / half) * 0.5
        m.add(sphere(rr, 24, 16).move(x, rr * 0.75, r.uniform(-0.4, 0.4)), "puff")
    for k in range(2):
        x = r.uniform(-half * 0.45, half * 0.45) + (k - 0.5) * half * 0.5
        rr = r.uniform(1.5, 2.1)
        m.add(sphere(rr, 28, 18).move(x, 1.2 + rr * 0.6, r.uniform(-0.6, -0.2)), "puff")
    m.add(rounded_box(half * 2, 1.2, 2.0, 0.55, 3).move(0, 0.6, 0), "puff")       # the flat bottom
    return m


CLOUD_LIGHT = dict(TOON, ground=(0.72, 0.8, 0.98), sky=(1, 1, 1), amb=0.62, key_int=0.7)

cells = [
    ("oak", G.tree("oak", leaves="blobs", seed=1, crown_color="#6cc96a")),
    ("oak2", G.tree("oak", leaves="blobs", seed=4, crown_color="#8fd45a")),
    ("birch", G.tree("birch", leaves="blobs", seed=2, crown_color="#a6dd6a")),
    ("pine", pine()),
    ("lolly", lolly()),
    ("lolly2", lolly("#5fc48a", 5, 3)),
    ("poplar", poplar()),
    ("bush", bush()),
]
S = 256
atlas = Image.new("RGBA", (S * 4, S * 4), (0, 0, 0, 0))
meta = {}
for i, (name, m) in enumerate(cells):
    im = G.render(m, (S, S), yaw=0, pitch=6, persp=False, toon=3, lines=True, ss=3, shadows=True, ao=False,
                  light=TOON, outline="#2a2140", margin=0.03)
    bb = im.getbbox()
    im = im.crop(bb)
    # each fills its cell; the game sets the size
    k = min((S - 4) / im.width, (S - 4) / im.height)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    cx, cy = (i % 4) * S, (i // 4) * S
    ox, oy = cx + (S - im.width) // 2, cy + S - im.height - 2      # bottom-centre aligned
    atlas.alpha_composite(im, (ox, oy))
    meta[name] = {"x": ox, "y": oy, "w": im.width, "h": im.height}
import forge as F
for i, (name, m) in enumerate([("cloud1", cloud(1, 6)), ("cloud2", cloud(5, 5)), ("cloud3", cloud(9, 7)), ("cloud4", cloud(12, 4))]):
    im = G.render(m, (2 * S, S), yaw=0, pitch=8, persp=False, toon=3, lines=False, ss=3, shadows=False, ao=False,
                  light=CLOUD_LIGHT, outline=None, margin=0.04)
    im = F.op_outline(im.crop(im.getbbox()), 3, "#7d93c4")
    k = min((2 * S - 4) / im.width, (S - 4) / im.height)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    cx, cy = (i % 2) * 2 * S, (2 + i // 2) * S
    ox, oy = cx + (2 * S - im.width) // 2, cy + S - im.height - 2
    atlas.alpha_composite(im, (ox, oy))
    meta[name] = {"x": ox, "y": oy, "w": im.width, "h": im.height}
atlas.save(f"{OUT}/scenery.webp", quality=90, method=6, alpha_quality=95)
for k, v in meta.items():
    print(f"  {k}: {json.dumps(v).replace(chr(34), '')},")
