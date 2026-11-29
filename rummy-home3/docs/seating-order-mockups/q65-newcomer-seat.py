import math
from PIL import Image, ImageDraw, ImageFont

F = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
f = lambda s, b=False: ImageFont.truetype(FB if b else F, s)

GREEN, GOLD, GREY, INK, BG = "#1f5c3f", "#e0a526", "#9aa59f", "#1d2420", "#fbf8ef"
COLORS = {"M": "#7b3fa0", "R": "#2e6fd1", "P": "#c0392b", "S": "#16866b", "K": "#c4621d", "T": GOLD}
NAMES = {"M": "Meena", "R": "Ravi", "P": "Priya", "S": "Sunil", "K": "Kiran", "T": "Tara"}

# Clockwise on screen from the top (D138): highest at top, seats count down anticlockwise.
BASE = ["M", "R", "P", "S", "K"]  # Kiran (seat 4) deals the next round; cards go anticlockwise


def panel(d, ox, title, sub, ring, deals, note, tag):
    W = 600
    d.rounded_rectangle([ox + 10, 10, ox + W - 10, 990], 28, fill="white", outline="#e3dccb", width=2)
    d.text((ox + 40, 34), tag, font=f(30, True), fill=GOLD if tag.startswith("A") else GREEN)
    d.text((ox + 40, 76), title, font=f(30, True), fill=INK)
    d.text((ox + 40, 118), sub, font=f(22), fill="#56615b")
    cx, cy, r = ox + W // 2, 380, 165
    d.ellipse([cx - r - 40, cy - r - 40, cx + r + 40, cy + r + 40], fill="#eef4ee")
    n = len(ring)
    for i, p in enumerate(ring):
        a = -math.pi / 2 + 2 * math.pi * i / n
        x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        rad = 44
        if p == "T":
            d.ellipse([x - rad - 8, y - rad - 8, x + rad + 8, y + rad + 8], outline=GOLD, width=6)
        d.ellipse([x - rad, y - rad, x + rad, y + rad], fill=COLORS[p])
        d.text((x, y), p, font=f(34, True), fill="white", anchor="mm")
        d.text((x, y + rad + 22), NAMES[p], font=f(20, p == "T"), fill=INK, anchor="mm")
        if p == "K":
            d.rounded_rectangle([x - 42, y + rad + 36, x + 42, y + rad + 66], 12, fill=GREEN)
            d.text((x, y + rad + 51), "deals", font=f(18, True), fill="white", anchor="mm")
    d.arc([cx - 70, cy - 70, cx + 70, cy + 70], 200, 520, fill=GREY, width=5)
    ax, ay = cx + 70 * math.cos(math.radians(200)), cy + 70 * math.sin(math.radians(200))
    d.polygon([(ax - 14, ay + 2), (ax + 12, ay + 2), (ax - 2, ay + 22)], fill=GREY)
    d.text((cx, cy), "cards go\nanticlockwise", font=f(18), fill="#56615b", anchor="mm", align="center")
    y0 = 640
    d.text((ox + 40, y0), "Who deals, from the next round on", font=f(22, True), fill=INK)
    for j, p in enumerate(deals):
        yy = y0 + 40 + j * 34
        d.text((ox + 50, yy), f"Round {3 + j}", font=f(20), fill="#56615b")
        d.text((ox + 170, yy), NAMES[p], font=f(20, p == "T"), fill=GOLD if p == "T" else INK)
    for k, line in enumerate(note):
        d.text((ox + 40, 912 + k * 30), line, font=f(20, k == 0), fill=INK)


img = Image.new("RGB", (1240, 1000), BG)
d = ImageDraw.Draw(img)
ringA = ["M", "R", "P", "S", "K", "T"]  # Tara straight after Kiran clockwise: his left hand
ringB = ["M", "R", "P", "S", "T", "K"]  # Tara straight before Kiran: his right hand, first card
panel(d, 0, "On the dealer's LEFT hand", "(built in #189)",
      ringA, ["K", "S", "P", "R", "M", "T", "K"],
      ["Tara gets cards last, deals last.", "Nobody else's turn moves."], "A")
panel(d, 620, "On the dealer's RIGHT hand", "(the seat before 057; old 054 seat)",
      ringB, ["K", "T", "S", "P", "R", "M", "K"],
      ["Tara gets the first card, deals next.", "Everyone else deals one round later."], "B")
img.save("/tmp/q65/q65-newcomer-seat.png")
