#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Merge second-look captures (raw2/ + state2.json) into the main set (raw/ + state.json).

  python3 -I merge_extra.py

Rules
  * extra shot ok:
      - adopt if the main shot was missing or had bad evidence (error page / bot wall / 404 / loader);
      - otherwise adopt only when the new shot carries clearly more content (an image that was
        stuck on a preloader becomes the real page);
  * main shot had bad evidence and the extra pass failed -> drop the main shot entirely,
    so the site shows the letter placeholder instead of an error screen.
"""
import json
import os
import re

from PIL import Image, ImageFilter, ImageStat

HERE = os.path.dirname(os.path.abspath(__file__))
RAW, RAW2 = os.path.join(HERE, "raw"), os.path.join(HERE, "raw2")
state_path = os.path.join(HERE, "state.json")
state = json.load(open(state_path, encoding="utf-8"))
state2 = json.load(open(os.path.join(HERE, "state2.json"), encoding="utf-8")) if os.path.exists(os.path.join(HERE, "state2.json")) else {}
sites = json.load(open(os.path.join(HERE, "sites.json"), encoding="utf-8"))

BAD_HEAD = re.compile(
    r"无法访问此网站|this site can.?t be reached|err_connection|err_name_not_resolved|err_timed_out|dns_probe|"
    r"access blocked|access denied|attention required|just a moment|checking your browser|verify you are human|请稍候|正在检查|"
    r"this page isn.?t working|page not found|404 not found|there isn.?t a github pages site|"
    r"undergoing maintenance|be right back|temporarily unavailable|维护中|站点升级|we.ll be back", re.I)
BAD_TITLE = re.compile(
    r"^(404|403|500|502|503|error|not found|access blocked|access denied|just a moment|attention required|请稍候|无法访问|网页走丢|this site can|"
    r"502 bad gateway|site not found|page not found|welcome to nginx|index of)", re.I)
LOADER_HEAD = re.compile(r"^\s*(loading|loading\.\.\.|0%|1\d%|2\d%|3\d%|4\d%|5\d%|6\d%|7\d%|8\d%|9\d%|100%)\s*$", re.I)


def bad_evidence(st):
    if not st or st.get("status") != "ok":
        return True
    title, head = (st.get("title") or "").strip(), (st.get("head") or "").strip()
    return bool(BAD_HEAD.search(head) or BAD_TITLE.search(title) or LOADER_HEAD.search(head))


def metrics(path):
    im = Image.open(path).convert("L").resize((96, 60), Image.BILINEAR)
    st = ImageStat.Stat(im)
    hist = im.histogram()
    dom = max(range(256), key=lambda i: hist[i])
    far = sum(hist[i] for i in range(256) if abs(i - dom) > 24) / sum(hist)
    edge = ImageStat.Stat(im.filter(ImageFilter.FIND_EDGES)).mean[0]
    return st.stddev[0] + 60 * far + 3 * edge


adopt, keep, dropped = [], [], []
for s in sites:
    sid, url = s["id"], s["网址"]
    old_p, new_p = os.path.join(RAW, sid + ".jpg"), os.path.join(RAW2, sid + ".jpg")
    old_bad = bad_evidence(state.get(url))
    r = state2.get(sid)
    if r and r.get("status") == "ok" and os.path.exists(new_p):
        take = old_bad
        if not take and os.path.exists(old_p):
            take = metrics(new_p) > metrics(old_p) * 1.15
        if take or not os.path.exists(old_p):
            os.replace(new_p, old_p)
            adopt.append(sid)
        else:
            keep.append((sid, "extra not better"))
    elif old_bad:
        if os.path.exists(old_p):
            os.remove(old_p)
            dropped.append(sid)
        if url in state:
            state[url] = {**state[url], "status": "invalid", "error": "bad page evidence; second look failed"}

json.dump(state, open(state_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"adopted {len(adopt)} second-look shots, kept main for {len(keep)}, dropped {len(dropped)} bad shots")
print("dropped ids:", " ".join(dropped[:60]))
