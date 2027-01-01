"""Generate the Open Graph cards (1200x630) that show up in link previews, and the icons.

Run after changing the headline, a page title, or a number shown here:
    npm ci && pip install pillow fonttools brotli
    python scripts/og.py

Every card uses the site's one recurring mark: the first result struck out, beside what held up.
The numbers are copied from src/data/claims.ts. Keep them in sync.
"""

from __future__ import annotations

import io
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "og"
GEIST = ROOT / "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"
BG, TEXT, DIM, FAINT, ACCENT, BAD, LINE = (23, 25, 28), (236, 235, 230), (180, 183, 188), (143, 148, 156), (130, 200, 213), (239, 148, 134), (70, 73, 77)
W, H, M = 1200, 630, 80

NAME, ROLE = "Avnish Singh", "AI/ML Engineer"
HEADLINE = "I build AI systems, then I try to break them."

# title, line, struck out, what held up, what it is. Words instead of numbers are set smaller.
CARDS = {
    "cancer-fusion": ("Cancer Fusion AI", "A skin-lesion classifier that failed on outside images, and the rebuild.", "0.653", "0.782", "balanced accuracy on the ISIC 2018 test set"),
    "aegisops": ("AegisOps", "Flood response planning where checks can stop a plan and two people have to agree.", "A language model writes the plan", "A solver does", ""),
    "omitbench": ("OmitBench", "A benchmark for what coding agents leave out without saying so.", "An LLM judge beats my detector", "Only on test code", ""),
    "startup": ("Startup Success Predictor", "A live model, without the columns that gave the answer away.", "0.8339", "0.7983", "test AUC with and without leaked funding data"),
    "neural-forge": ("NeuralForge", "A visual editor for image-generation pipelines that only repeats what changed.", "", "React Flow, FastAPI, WebSockets", ""),
    "cinemind": ("CineMind", "A film recommender that beat a perfect oracle, which can't happen.", "0.1844", "0.1384", "Recall@10 once the features stopped seeing the answer"),
    "integrity-analyzer": ("Integrity Analyzer", "Finds safety checks that AI-written code defines and never calls.", "The tests pass", "The check never runs", ""),
    "try": ("Try to fool my code checkers", "Two detectors I wrote, running on your code in your browser.", "“It’s done”", "Not all of it", ""),
    "architecture": ("Architecture explorer", "Six systems you can click through, down to the line of code.", "", "What it does, why, and where it fails", ""),
    "playground": ("Machine learning playground", "Run one of my models in your browser, and see what a data leak is worth.", "", "Real models, real predictions", ""),
    "logs": ("Build logs", "What broke, how I found it and what I'd do differently.", "", "Every one links to the evidence", ""),
}

_ttf = io.BytesIO()
_f = TTFont(GEIST)
_f.flavor = None
_f.save(_ttf)


def font(size: int, weight: int) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(io.BytesIO(_ttf.getvalue()), size)
    f.set_variation_by_axes([weight])
    return f


def wrap(d, text, f, width):
    lines, line = [], ""
    for word in text.split():
        trial = f"{line} {word}".strip()
        if d.textlength(trial, font=f) > width and line:
            lines.append(line)
            line = word
        else:
            line = trial
    return [*lines, line]


def balanced(d, text, f, width):
    """The narrowest wrap with the same number of lines, so no word is left alone on the last one."""
    count = len(wrap(d, text, f, width))
    while len(wrap(d, text, f, width - 10)) == count and all(d.textlength(x, font=f) <= width - 10 for x in wrap(d, text, f, width - 10)):
        width -= 10
    return wrap(d, text, f, width)


def block(d, xy, text, f, fill, width, leading):
    x, y = xy
    for line in balanced(d, text, f, width):
        d.text((x, y), line, font=f, fill=fill)
        y += leading
    return y


def struck(d, x, y, text, f, width):
    d.text((x, y), text, font=f, fill=FAINT)
    w = d.textlength(text, font=f)
    top, bottom = d.textbbox((x, y), "x0", font=f)[1::2]
    mid = (top + bottom) / 2 + width
    d.rectangle((x - 2, mid, x + w + 2, mid + width), fill=BAD)
    return w


def base():
    img = Image.new("RGB", (W, H), BG)
    return img, ImageDraw.Draw(img)


def signature(d, y=H - 92):
    d.line((M, y - 26, W - M, y - 26), fill=LINE, width=1)
    d.text((M, y), NAME, font=font(28, 600), fill=TEXT)
    d.text((M + d.textlength(NAME, font=font(28, 600)) + 16, y), ROLE, font=font(28, 400), fill=DIM)


def card(title, line, was, now, unit):
    img, d = base()
    y = block(d, (M, 72), title, font(68, 600), TEXT, W - 2 * M, 76) + 14
    y = block(d, (M, y), line, font(34, 400), DIM, W - 2 * M - 60, 46)
    number = bool(was) and was[0].isdigit()
    if number:
        f = font(120, 600)
        w = struck(d, M, 298, was, font(120, 500), 7)
        d.text((M + w + 48, 298), now, font=f, fill=TEXT)
        d.text((M, 438), unit, font=font(28, 400), fill=DIM)
    elif was:
        struck(d, M, 352, was, font(46, 500), 4)
        d.text((M, 416), now, font=font(46, 600), fill=TEXT)
    else:
        d.text((M, 416), now, font=font(40, 500), fill=ACCENT)
    signature(d)
    return img


def default():
    img, d = base()
    photo = ImageOps.fit(Image.open(ROOT / "src/assets/avnish.jpg").convert("RGB"), (116, 116), Image.LANCZOS)
    img.paste(photo, (M, 76))
    d.text((M + 142, 92), NAME, font=font(38, 600), fill=TEXT)
    d.text((M + 142, 140), ROLE, font=font(34, 400), fill=DIM)
    block(d, (M - 3, 246), HEADLINE, font(92, 600), TEXT, W - 2 * M, 98)
    d.line((M, H - 118, W - M, H - 118), fill=LINE, width=1)
    d.text((M, H - 92), "Machine learning, deep learning, LLM systems, agentic AI, backend", font=font(28, 400), fill=DIM)
    return img


def icon(size=180):
    s = size / 32
    img = Image.new("RGB", (size, size), BG)
    d = ImageDraw.Draw(img)
    d.rectangle((7 * s, 8.5 * s, 25 * s, 14 * s), fill=(107, 112, 120))
    d.rectangle((5 * s, 10.2 * s, 27 * s, 12.3 * s), fill=BAD)
    d.rectangle((7 * s, 18 * s, 25 * s, 23.5 * s), fill=ACCENT)
    return img


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    default().save(OUT / "default.png", optimize=True)
    for key, parts in CARDS.items():
        card(*parts).save(OUT / f"{key}.png", optimize=True)
    icon().save(ROOT / "public" / "apple-touch-icon.png", optimize=True)
    # Browsers ask for this one when a PDF is opened on its own.
    icon(192).save(ROOT / "public" / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    print(f"wrote {len(CARDS) + 1} cards and the icons")
