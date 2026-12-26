#!/usr/bin/env python3
"""What words mean, as numbers -> data/word_vectors.bin, for a search that no name or phrase here has word for word.

Usage: uv run --with numpy --with safetensors --with wordfreq --with 'tokenizers<1' scripts/fetch_word_vectors.py
Run it after a change to data/needs_manual.json or data/courses.json: a word that is not in the file means nothing to search.

Words: the 30,000 most common English ones (wordfreq), then the others of data/needs_manual.json and of the courses' titles and
subjects. Each word's vector is the sum of its parts' in potion-base-32M, a table made from a language model, cut down to 64
numbers of 4 bits (PCA). The model's two files are kept in data/ref/ (git-ignored, 130 MB). The same input gives the same bytes.

The file, gzipped, read by viewer/src/map/places/query/meaning.ts: how many words and how many numbers each (uint32), every
word's 32-bit FNV-1a hash, the most common first, then its numbers, two in a byte, the low half first, -7 to 7.
"""
import gzip
import json
import re
import struct
import urllib.request
from pathlib import Path

import numpy as np
from safetensors.numpy import load_file
from tokenizers import Tokenizer
from wordfreq import top_n_list

DATA = Path(__file__).resolve().parent.parent / "data"
CACHE = DATA / "ref" / "potion-base-32M"
MODEL = "https://huggingface.co/minishlab/potion-base-32M/resolve/1e5a03f8eeb2c98b928fbbd846f22f816360919f/"
COMMON, SIZE, TOP = 30_000, 64, 7


def get(name):
    path = CACHE / name
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(MODEL + name, timeout=600) as r:
            body = r.read()
        path.write_bytes(body)
    return str(path)


def split(text):
    return re.findall(r"[a-z0-9]+", text.lower().replace("'", ""))


def vocabulary():
    common = [w for w in top_n_list("en", 80_000) if re.fullmatch(r"[a-z]{2,}", w)][:COMMON]
    needs, courses = (json.loads((DATA / f).read_text()) for f in ("needs_manual.json", "courses.json"))
    own = [t for part in ("needs", "alike", "subjects") for key, phrases in needs[part].items() for t in [key, *phrases]]
    own += [t for c in courses["courses"] for t in (c["title"], c["subjectName"])]
    return list(dict.fromkeys(common + sorted({w for t in own for w in split(t) if re.fullmatch(r"[a-z]{2,}|[a-z]*\d[a-z]+", w)})))


def vectors(vocab):
    parts, tokens = load_file(get("model.safetensors"))["embeddings"], Tokenizer.from_file(get("tokenizer.json"))
    unknown = tokens.token_to_id("[UNK]")
    full = np.stack([parts[[i for i in tokens.encode(w, add_special_tokens=False).ids if i != unknown]].sum(0) for w in vocab])
    # axes and scale from the common words only, so a new phrase moves no other word
    _, axes = np.linalg.eigh(np.cov(full[:COMMON].T))
    small = full @ axes[:, ::-1][:, :SIZE]
    return np.clip(np.round(small / (np.quantile(np.abs(small[:COMMON]), .9995) / TOP)), -TOP, TOP).astype(np.int8)


def fnv(word):
    x = 2166136261
    for c in word:
        x = ((x ^ ord(c)) * 16777619) & 0xffffffff
    return x


if __name__ == "__main__":
    vocab = vocabulary()
    hashes, q = np.array([fnv(w) for w in vocab], "<u4"), vectors(vocab)
    assert len(set(hashes.tolist())) == len(vocab), "two words share a hash"
    body = ((q[:, 0::2] & 15) | ((q[:, 1::2] & 15) << 4)).astype(np.uint8)
    out = gzip.compress(struct.pack("<II", len(vocab), SIZE) + hashes.tobytes() + body.tobytes(), 9, mtime=0)
    (DATA / "word_vectors.bin").write_bytes(out)
    print(f"wrote {len(vocab)} words to data/word_vectors.bin, {len(out) / 1e6:.2f} MB")
