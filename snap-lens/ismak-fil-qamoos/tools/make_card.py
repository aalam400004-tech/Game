"""Draws Assets/Textures/card.png: the card background (no text).

Light purple frame, cream card, dark purple stripe on the right edge,
thin dividers. Text and yellow pills are added live by DictionaryLens.ts.
Positions use the same -1..1 card coordinates as SLOTS in that script.

usage: python3 make_card.py <out.png>
"""
import sys
from PIL import Image, ImageDraw

W, H = 720, 1080
S = 2  # supersample for smooth corners
FRAME = (230, 218, 251)
CREAM = (255, 249, 236)
STRIPE = (74, 42, 134)
LINE = (220, 208, 240)


def y(a):  # card anchor (-1..1, up) -> pixel row
    return (1 - a) / 2 * H * S


def x(a):
    return (a + 1) / 2 * W * S


def main(out):
    img = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, W * S - 1, H * S - 1], radius=56 * S, fill=FRAME)
    inset = 20 * S
    inner = [inset, inset, W * S - inset, H * S - inset]
    # stripe: draw the inner card in stripe colour, then cover all but the right edge in cream
    d.rounded_rectangle(inner, radius=40 * S, fill=STRIPE)
    stripe_w = 30 * S
    card = Image.new("L", img.size, 0)
    ImageDraw.Draw(card).rounded_rectangle(inner, radius=40 * S, fill=255)
    cream = Image.new("L", img.size, 0)
    ImageDraw.Draw(cream).rectangle([0, 0, inner[2] - stripe_w, H * S], fill=255)
    from PIL import ImageChops
    mask = ImageChops.multiply(card, cream)
    img.paste(Image.new("RGBA", img.size, CREAM + (255,)), (0, 0), mask)
    # yellow bookmark ribbon
    bx = inner[0] + 46 * S  # top-left corner, away from the name
    d.polygon([(bx, inset), (bx + 44 * S, inset), (bx + 44 * S, inset + 110 * S),
               (bx + 22 * S, inset + 90 * S), (bx, inset + 110 * S)], fill=(255, 214, 92))
    # dividers (between sections)
    for a in (0.475, 0.02, -0.715):
        d.rounded_rectangle([x(-0.84), y(a) - 1.5 * S, x(0.80), y(a) + 1.5 * S], radius=2 * S, fill=LINE)
    img = img.resize((W, H), Image.LANCZOS)
    img.save(out, optimize=True)
    print("wrote", out)


if __name__ == "__main__":
    main(sys.argv[1])
