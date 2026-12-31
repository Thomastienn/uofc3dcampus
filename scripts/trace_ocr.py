"""Room numbers printed in the image of a plan, read by tesseract (its command line). Used by trace_raster.py."""

import re
import subprocess
from collections import Counter
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np

OCR_WORD = re.compile(r"^(\d?)\d{2,3}[A-Z]{0,2}$")  # "34", "124VA", "300RF", "2270K"; group 1 is the storey digit


def ocr(img, psm):
    """The rows of tesseract's table of what it reads in an image."""
    return subprocess.run(["tesseract", "stdin", "stdout", "--psm", str(psm), "-c",
                           "tessedit_char_whitelist=0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", "tsv"],
                          input=cv2.imencode(".png", img)[1].tobytes(), capture_output=True, check=True).stdout.decode().splitlines()[1:]


def ocr_labels(img, again=False):
    """Room numbers printed in a BGR plan -> {text: (x, y) px of the number's centre}, bool mask of the print itself.
    again: read each word the sheet gave no number for once more on its own (a pasted plan, whose print is sharp enough)."""
    dark = (img.max(axis=2) < 100).astype(np.uint8)  # numbers are black; grey/red linework is lighter
    h = cv2.connectedComponentsWithStats(dark)[2][1:, 3]
    ch = int(np.bincount(h[(h >= 5) & (h <= 40)]).argmax())  # commonest blob height = character height
    line = np.ones((1, int(1.5 * ch)), np.uint8)  # cut long lines off characters that touch them
    lines = cv2.morphologyEx(dark, cv2.MORPH_OPEN, line) | cv2.morphologyEx(dark, cv2.MORPH_OPEN, line.T)
    dark &= ~lines
    _, lab, st, _ = cv2.connectedComponentsWithStats(dark)
    chars = np.r_[False, (st[1:, 3] >= 0.8 * ch) & (st[1:, 3] <= ch + 2) & (st[1:, 2] <= 1.5 * ch)][lab].astype(np.uint8)
    words = cv2.connectedComponentsWithStats(cv2.dilate(chars, np.ones((1, ch // 2 * 2 + 1), np.uint8)))[2][1:, :4]
    words = [(x, y, w, h) for x, y, w, h in words if ch <= w <= 7 * ch and h <= 1.6 * ch]
    # every word crop (other ink blanked) on its own row of one sheet: one tesseract run per page
    gray = np.where(cv2.dilate(chars, np.ones((3, 3), np.uint8)) > 0, cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), 255)
    p, row = ch // 3, 3 * ch
    sheet = np.full((row * (len(words) + 1), 9 * ch), 255, np.uint8)
    for i, (x, y, w, h) in enumerate(words):
        c = gray[max(0, y - p):y + h + p, max(0, x - p):x + w + p]
        sheet[row * i + ch // 2:row * i + ch // 2 + c.shape[0], ch:ch + c.shape[1]] = c
    big = cv2.resize(sheet, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)  # tesseract misreads small type (Z as 2)
    reads = {}
    for r in ocr(big, 6):
        f = r.split("\t")
        if len(f) == 12 and f[11].strip():
            i = (int(f[7]) + int(f[9]) // 2) // 3 // row
            reads[i] = reads.get(i, "") + f[11].strip()
    if again:
        unread = [i for i in range(len(words)) if not OCR_WORD.match(reads.get(i, ""))]
        alone = [cv2.copyMakeBorder(big[3 * row * i:3 * row * (i + 1)], row, row, 0, 0, cv2.BORDER_CONSTANT, value=255) for i in unread]
        with ThreadPoolExecutor(4) as pool:
            for i, rows in zip(unread, pool.map(lambda word: ocr(word, 8), alone)):
                reads[i] = "".join(f[11].strip() for r in rows if len(f := r.split("\t")) == 12)
    ms = [(m, words[i]) for i, t in reads.items() if i < len(words) and (m := OCR_WORD.match(t))]
    long = [bool(re.match(r"\d{4}", m[0])) for m, _ in ms]
    if 2 * sum(long) < len(ms):  # a building of 3-digit numbers (ENE): a fourth digit is a line read as 1
        ms = [w for w, four in zip(ms, long) if not four]
    storey = Counter(m[1] for m, _ in ms).most_common(1)[0][0] if ms else None
    found = {}
    for m, (x, y, w, h) in ms:
        if m[1] == storey:  # a stray first digit is a misread (a wall read as 4, a cut-off number)
            found.setdefault(m[0], []).append((int(x + w // 2), int(y + h // 2)))
    printed = np.zeros(dark.shape, np.uint8)
    for i, t in reads.items():
        if i < len(words) and re.search(r"\d\d", t):  # a door arc or a stair tread reads as one letter
            x, y, w, h = words[i]
            printed[max(0, y - 1):y + h + 1, max(0, x - 1):x + w + 1] = 1
    printed &= cv2.dilate(chars, np.ones((3, 3), np.uint8)) & ~lines
    return {t: ps[0] for t, ps in found.items() if len(ps) == 1}, printed > 0  # read in two places: one is a misread
