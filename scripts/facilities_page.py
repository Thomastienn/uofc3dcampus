"""One UCalgary Facilities building page -> its facts, as printed. Used by fetch_facilities.py.

The pages are laid out by hand, so nothing is assumed beyond the headings: text is filed under the <h2> and <h3> it
follows, and whatever fits no named field is kept in "other". Only address, abbreviation and number are read out of
the text (the labelled lines under the title); every line also stays in "header" as printed.
"""
import re
from html.parser import HTMLParser
from urllib.parse import urljoin

BLOCKS = {"h1", "h2", "h3", "h4", "h5", "h6", "p", "li"}
SKIP = {"script", "style", "svg"}
LABELS = {"address": "address", "building abbreviation": "abbreviation", "building number": "number"}


class Blocks(HTMLParser):
    """<main> flattened: blocks [tag, class, text with "\\n" at each <br>], links and photos, in page order."""

    def __init__(self, base):
        super().__init__()
        self.base, self.on, self.skip = base, False, 0
        self.blocks, self.links, self.photos = [], [], []
        self.open = self.link = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.on = self.on or tag == "main"
        if not self.on:
            return
        if self.open and self.open[0] == "text" and tag != "br":
            self.open = None  # loose text ends at the next tag
        if tag in SKIP:
            self.skip += 1
        elif tag in BLOCKS:
            self.open = [tag, a.get("class") or "", ""]
            self.blocks.append(self.open)
        elif tag == "br" and self.open:
            self.open[2] += "\n"
        elif tag == "a" and a.get("href"):
            self.link = {"text": "", "url": urljoin(self.base, a["href"])}
            self.links.append(self.link)
        elif tag == "img" and a.get("src"):
            self.photos.append({"url": urljoin(self.base, a["src"]), "alt": a.get("alt") or None})
        elif tag == "iframe" and a.get("src"):
            self.links.append({"text": a.get("title") or "", "url": urljoin(self.base, a["src"])})

    def handle_endtag(self, tag):
        if tag == "main":
            self.on = False
        elif tag in SKIP:
            self.skip = max(0, self.skip - 1)
        elif tag in BLOCKS or (self.open and self.open[0] == "text"):
            self.open = None
        if tag == "a":
            self.link = None

    def handle_data(self, data):
        text = re.sub(r"\s+", " ", data)
        if not self.on or self.skip or not text.strip():
            return
        if self.link is not None:
            self.link["text"] += text
        if self.open is None:
            if self.link is not None:
                return  # a button: its text is the link's
            self.open = ["text", "", ""]  # text outside any heading or paragraph: kept too
            self.blocks.append(self.open)
        self.open[2] += text


def lines(text):
    return [s for s in (" ".join(part.split()) for part in text.split("\n")) if s]


def page(html, url):
    """A building page's HTML -> {url, name, address, abbreviation, number, header, description, descriptionBy,
    inside, construction {heading: [lines]}, other [{section, part, text}], photos [{url, alt}], links [{text, url}]}.
    A field the page lacks is None or empty. Photos are URLs only."""
    p = Blocks(url)
    p.feed(html)
    out = {"url": url, "name": None, "address": None, "abbreviation": None, "number": None, "header": [],
           "description": None, "descriptionBy": [], "inside": [], "construction": {}, "other": [],
           "photos": p.photos, "links": [{"text": k["text"].strip(), "url": k["url"]} for k in p.links]}
    h2 = h3 = None
    quoted = False  # the last block was the quote's byline: a plain <p> right after it is the byline's second line
    for tag, cls, text in p.blocks:
        ls = lines(text)
        if not ls:
            continue
        if quoted and tag == "p" and not cls:
            cls = "quote-by"
        quoted = "quote" in cls
        if tag == "h1" and out["name"] is None:
            out["name"] = " ".join(ls)
        elif tag == "h2":
            h2, h3 = " ".join(ls), None
        elif tag == "h3":
            h3 = " ".join(ls)
            if h2 == "Building Construction":
                out["construction"].setdefault(h3, [])
        elif "quotation" in cls and out["description"] is None:
            out["description"] = " ".join(ls)
        elif "quote" in cls:
            out["descriptionBy"] += ls
        elif h2 is None:
            out["header"] += ls
        elif h2 == "What's inside?" and h3 is None:
            out["inside"] += ls
        elif h2 == "Building Construction" and h3:
            out["construction"][h3] += ls
        else:
            out["other"].append({"section": h2, "part": h3, "text": ls})
    for line in out["header"]:
        m = re.match(r"(address|building abbreviation|building number)\s*:?\s*(.+)", line, re.I)
        if m and out[LABELS[m.group(1).lower()]] is None:
            out[LABELS[m.group(1).lower()]] = m.group(2)
    return out
