# Tekent oefenfiguren (SVG) in de stijl van de 42-afbeelding: navy shirt, donkere short, lichte achtergrond.
import math, os
SHIRT, SHIRT_V = "#24324f", "#1a2540"
SHORT, SHORT_V = "#191c24", "#111318"
HUID, HUID_V = "#c98f6b", "#ad7656"
HAAR = "#4a3426"
SCHOEN, SCHOEN_V, ZOOL = "#2e3d5c", "#243049", "#e8ebf0"
VLOER = 440

def v(a, b): return (b[0]-a[0], b[1]-a[1])
def ln(p): return math.hypot(*p)
def nrm(p): l = ln(p) or 1; return (p[0]/l, p[1]/l)
def add(a, b, k=1): return (a[0]+k*b[0], a[1]+k*b[1])
def lerp(a, b, t): return (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)
def perp(d): return (-d[1], d[0])

def lijn(a, b, w, kl): return f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{kl}" stroke-width="{w}" stroke-linecap="round"/>'
def rondje(c, r, kl, extra=""): return f'<circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="{r}" fill="{kl}" {extra}/>'
def veelhoek(pts, kl, rond=0):
    d = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    s = f' stroke="{kl}" stroke-width="{rond}" stroke-linejoin="round"' if rond else ""
    return f'<polygon points="{d}" fill="{kl}"{s}/>'

def arm(sh, el, wr, ver=False):
    sh_k, h = (SHIRT_V, HUID_V) if ver else (SHIRT, HUID)
    hand = add(wr, nrm(v(el, wr)), 8)
    return (lijn(el, wr, 19, h) + lijn(sh, el, 23, h) + lijn(sh, lerp(sh, el, .45), 31, sh_k)
            + rondje(hand, 11.5, h))

def been(hip, kn, an, toe, ver=False):
    sk, h, sch = (SHORT_V, HUID_V, SCHOEN_V) if ver else (SHORT, HUID, SCHOEN)
    voet = nrm(v(an, toe))
    hiel = add(an, voet, -8)
    return (lijn(kn, an, 27, h) + lijn(hip, kn, 33, h) + lijn(hip, lerp(hip, kn, .62), 42, sk)
            + lijn(hiel, toe, 23, sch) + lijn(add(hiel, perp(voet), 7), add(toe, perp(voet), 7), 7, ZOOL))

def romp(n, hip, ws, wh, voorkant=False):
    d = nrm(v(n, hip)); p = perp(d)
    top = add(n, d, -2)
    pts = [add(top, p, ws/2), add(add(hip, d, 10), p, wh/2), add(add(hip, d, 10), p, -wh/2), add(top, p, -ws/2)]
    short = [add(hip, p, wh/2+1), add(add(hip, d, 26), p, wh/2+3), add(add(hip, d, 26), p, -wh/2-3), add(hip, p, -wh/2-1)]
    return veelhoek(short, SHORT, 12) + veelhoek(pts, SHIRT, 18) + (lijn(add(top, p, -10), add(top, p, 10), 5, "#2d3d60") if voorkant else "")

def hoofd(c, kruin, kijk=None, nek_van=None, nr=[0]):
    """kruin = richting naar boven van het hoofd; kijk = richting van het gezicht (None = van voren)."""
    nr[0] += 1; cid = f"h{nr[0]}"
    k = nrm(kruin)
    s = ""
    if nek_van: s += lijn(nek_van, c, 18, HUID_V)
    s += f'<clipPath id="{cid}"><circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="26"/></clipPath>'
    s += rondje(c, 26, HUID)
    if kijk:
        kj = nrm(kijk)
        s += rondje(add(add(c, k, 15), kj, -13), 26, HAAR, f'clip-path="url(#{cid})"')
        s += rondje(add(add(c, kj, 24), k, -2), 6, HUID)              # neus
        s += rondje(add(add(c, kj, -4), k, -3), 5.5, HUID_V)            # oor
        s += rondje(add(add(c, kj, 13), k, 5), 2.6, "#2a211c")          # oog
    else:
        s += rondje(add(c, k, 15), 25, HAAR, f'clip-path="url(#{cid})"')
        p = perp(k)
        for z in (1, -1): s += rondje(add(add(c, p, 9*z), k, -1), 2.6, "#2a211c")
        for z in (1, -1): s += rondje(add(c, p, 26*z), 5.5, HUID_V)
    return s

def schaduw(cx, rx, y=VLOER+6): return f'<ellipse cx="{cx}" cy="{y}" rx="{rx}" ry="9" fill="#000" opacity=".07"/>'
def mat(x0=56, x1=456): return f'<rect x="{x0}" y="{VLOER+2}" width="{x1-x0}" height="9" rx="4.5" fill="#d3d9e1"/>'

def svg(inhoud):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f4f6"/><stop offset="1" stop-color="#e5e8ec"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#bg)"/>{inhoud}</svg>'''

F = {}

# 1. Jumping jacks (van voren)
H, N = (256, 272), (256, 166)
F["jumpingjacks"] = svg(schaduw(256, 130)
    + been((242, 276), (214, 352), (190, 426), (172, 438)) + been((270, 276), (298, 352), (322, 426), (340, 438))
    + romp(N, H, 84, 64, True)
    + arm((222, 174), (180, 116), (152, 58)) + arm((290, 174), (332, 116), (360, 58))
    + hoofd((256, 128), (0, -1), None, N))

# 2. Wall sit (zijkant, rug tegen de muur)
H, N = (166, 318), (164, 204)
F["wallsit"] = svg('<rect x="96" y="40" width="46" height="406" rx="6" fill="#d5dbe3"/><rect x="138" y="40" width="4" height="406" fill="#c6cdd7"/>'
    + schaduw(240, 110)
    + arm((166, 214), (186, 276), (230, 298), True) + been((158, 316), (254, 314), (254, 424), (290, 432), True)
    + been(H, (266, 318), (266, 424), (302, 432))
    + romp(N, H, 50, 48)
    + arm((168, 216), (190, 280), (236, 302))
    + hoofd((170, 170), (0, -1), (1, 0), N))

# 3. Push-up (zijkant, bovenste stand)
N = (362, 290); d = nrm((-0.922, 0.387)); H = add(N, d, 120); K = add(H, d, 100); A = add(K, d, 98)
F["pushup"] = svg(mat() + schaduw(240, 170)
    + arm((350, 300), (350, 366), (352, 426), True) + been(add(H, (-4, -6)), add(K, (-4, -6)), add(A, (-4, -6)), (66, 436), True)
    + been(H, K, A, (74, 438)) + romp(N, H, 52, 48)
    + arm((358, 298), (360, 366), (362, 428))
    + hoofd(add(N, d, -40), (-d[0], -d[1]), (0.387, 0.922), N))

# 4. Abdominal crunch (op de rug, knieën gebogen)
H, N = (272, 416), (172, 370)
F["crunch"] = svg(mat() + schaduw(260, 190)
    + been((276, 410), (338, 340), (378, 420), (412, 430), True)
    + arm((176, 372), (230, 356), (282, 342), True)
    + been(H, (330, 344), (370, 422), (404, 432)) + romp(N, H, 50, 48)
    + arm((178, 376), (232, 364), (286, 352))
    + hoofd((142, 348), (-0.81, -0.59), (0.59, -0.81), N))

# 5. Triceps dip op een stoel
HOUT, HOUT_D = "#c79c6b", "#a97f52"
stoel = (f'<rect x="112" y="196" width="14" height="248" rx="5" fill="{HOUT_D}"/>'
         f'<rect x="196" y="322" width="12" height="122" rx="5" fill="{HOUT_D}"/>'
         f'<rect x="104" y="314" width="112" height="16" rx="6" fill="{HOUT}"/>')
H, N = (262, 318), (244, 200)
F["dip"] = svg(schaduw(260, 150) + stoel
    + arm((236, 208), (222, 262), (212, 318), True) + been((256, 314), (350, 300), (360, 424), (396, 432), True)
    + been(H, (356, 306), (366, 424), (402, 432)) + romp(N, H, 50, 48)
    + arm((240, 210), (226, 264), (216, 320))
    + hoofd((250, 166), (0, -1), (1, 0), N))

# 6. Hoge knieën (rennen op de plaats)
H, N = (256, 266), (264, 146)
F["hogeknieen"] = svg(schaduw(270, 90)
    + arm((262, 156), (302, 204), (340, 172), True) + been(H, (258, 354), (254, 428), (290, 436), True)
    + romp(N, H, 50, 48)
    + been(H, (352, 252), (350, 346), (384, 358))
    + arm((266, 158), (228, 212), (240, 266))
    + hoofd((272, 112), (0.1, -1), (1, 0.1), N))

# 7. Lunge (zijkant)
H, N = (250, 300), (254, 182)
F["lunge"] = svg(schaduw(250, 150)
    + arm((254, 192), (258, 256), (262, 312), True) + been(H, (206, 404), (130, 410), (110, 436), True)
    + romp(N, H, 50, 48)
    + been(H, (336, 312), (340, 424), (378, 434))
    + arm((258, 194), (262, 258), (266, 314))
    + hoofd((260, 148), (0, -1), (1, 0), N))

# 8. Push-up met rotatie (zijplank met gestrekte arm, van voren)
N = (380, 288); d = nrm((-0.902, 0.431)); p = perp(d)
H = add(N, d, 120); K = add(H, d, 100); A = add(K, d, 98)
F["pushuprotatie"] = svg(mat() + schaduw(250, 180)
    + been(add(H, p, -11), add(K, p, -11), add(A, p, -11), (80, 418), True)
    + been(add(H, p, 11), add(K, p, 11), add(A, p, 11), (88, 440))
    + romp(N, H, 82, 62, True)
    + arm(add(N, p, 36), (400, 378), (402, 428))
    + arm(add(N, p, -36), (360, 186), (358, 120))
    + hoofd(add(N, d, -40), (-d[0], -d[1]), None, N))

# 9 en 10. Kuitheffen op één been en op één been staan. Kijkt de figuur naar rechts, dan is het voorste been zijn
# rechterbeen; links is het spiegelbeeld.
def links(s):
    kop, rest = s.split('fill="url(#bg)"/>', 1)
    return kop + 'fill="url(#bg)"/><g transform="translate(512 0) scale(-1 1)">' + rest.replace("</svg>", "</g></svg>")
def pijl_omhoog(x, onder, boven, b=17):
    """Oranje pijl met witte rand, zoals op de stuurfoto's: groot genoeg om op de telefoon te zien."""
    k = boven + 2.3*b
    pts = [(x-b, onder), (x-b, k), (x-2.1*b, k), (x, boven), (x+2.1*b, k), (x+b, k), (x+b, onder)]
    return veelhoek(pts, "#ffffff", 12) + veelhoek(pts, "#ff6a00")

H, N = (238, 236), (244, 116)
F["kuit-r"] = svg('<rect x="370" y="40" width="46" height="406" rx="6" fill="#d5dbe3"/><rect x="370" y="40" width="4" height="406" fill="#c6cdd7"/>'
    + schaduw(258, 80)
    + arm((246, 128), (298, 172), (350, 158), True) + been((236, 238), (304, 278), (296, 352), (326, 364), True)
    + been(H, (242, 324), (240, 396), (272, 430)) + romp(N, H, 50, 48)
    + arm((246, 128), (228, 184), (236, 238))
    + hoofd((252, 82), (0.05, -1), (1, 0.05), N)
    + pijl_omhoog(172, 438, 322, 17))

H, N = (244, 266), (244, 146)
F["balans-r"] = svg(schaduw(256, 80)
    + arm((246, 158), (304, 186), (362, 176), True) + been((246, 264), (330, 286), (306, 366), (340, 380), True)
    + been(H, (246, 354), (243, 431), (284, 434)) + romp(N, H, 50, 48)
    + arm((242, 158), (184, 186), (126, 176))
    + hoofd((250, 112), (0, -1), (1, 0), N))
for k in ("kuit", "balans"): F[k + "-l"] = links(F[k + "-r"])

os.makedirs("teken", exist_ok=True)  # svg-bestanden in ./teken; render ze bijv. met Playwright op 512 × 512
for k, s in F.items(): open(f"teken/{k}.svg", "w").write(s)
print(", ".join(F))
