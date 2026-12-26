#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Flag suspicious screenshots (flat / near-empty / loading screens) and build contact sheets.

  python3 -I analyze.py            # write suspicious.json + sheets in sheets/
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageStat

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
SHEETS = os.path.join(HERE, "sheets")


def metrics(path):
    im = Image.open(path).convert("L")
    w, h = im.size
    small = im.resize((96, 60), Image.BILINEAR)
    st = ImageStat.Stat(small)
    mean, std = st.mean[0], st.stddev[0]
    # share of pixels that are "informative": away from the dominant tone
    hist = small.histogram()
    total = sum(hist)
    dom = max(range(256), key=lambda i: hist[i])
    far = sum(hist[i] for i in range(256) if abs(i - dom) > 24) / total
    # edge energy (after blur to suppress grain)
    edges = small.filter(ImageFilter.FIND_EDGES)
    edge = ImageStat.Stat(edges).mean[0]
    return {"mean": round(mean, 1), "std": round(std, 1), "far": round(far, 3), "edge": round(edge, 2), "w": w, "h": h}


def main():
    os.makedirs(SHEETS, exist_ok=True)
    rows, flagged = [], []
    for name in sorted(os.listdir(RAW)):
        if not name.endswith(".jpg"):
            continue
        gid = name[:-4]
        try:
            m = metrics(os.path.join(RAW, name))
        except Exception as exc:
            flagged.append(gid)
            continue
        m["id"] = gid
        rows.append(m)
        flat = m["std"] < 14 or m["far"] < 0.05
        # preloader-ish: mostly one very dark tone plus a tiny bright spot
        if flat or (m["mean"] < 14 and m["far"] < 0.12) or (m["mean"] > 246 and m["far"] < 0.08):
            flagged.append(gid)
    json.dump({"flagged": flagged, "rows": rows}, open(os.path.join(HERE, "suspicious.json"), "w"), indent=0)
    print(f"analyzed {len(rows)} shots, flagged {len(flagged)}")
    # contact sheets: 6 x 5 thumbnails each
    per = 36
    cols, tw, th = 6, 320, 200
    for s in range(0, len(flagged), per):
        chunk = flagged[s:s + per]
        rows_n = (len(chunk) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * tw, rows_n * (th + 18)), (18, 18, 22))
        draw = ImageDraw.Draw(sheet)
        for i, gid in enumerate(chunk):
            try:
                im = Image.open(os.path.join(RAW, gid + ".jpg")).convert("RGB").resize((tw, th), Image.LANCZOS)
            except Exception:
                im = Image.new("RGB", (tw, th), (60, 20, 20))
            x, y = (i % cols) * tw, (i // cols) * (th + 18)
            sheet.paste(im, (x, y))
            draw.text((x + 6, y + th + 3), gid, fill=(230, 230, 240))
        out = os.path.join(SHEETS, f"flag_{s // per + 1}.jpg")
        sheet.save(out, quality=82)
        print("sheet", out, len(chunk))


if __name__ == "__main__":
    main()
