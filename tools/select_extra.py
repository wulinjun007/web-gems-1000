#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Pick the screenshots that deserve a second look and write extra.json.

  python3 -I select_extra.py        # -> extra.json (+ prints a summary)

Bad evidence comes from three places:
  * the capture state (error / blocked, or page text that is really a browser error page,
    a bot wall, a 404 or a maintenance notice);
  * suspicious.json (flat images: preloader or empty page);
  * retry failures remembered in extra_done.json (so re-runs only ask for what is left).
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
sites = json.load(open(os.path.join(HERE, "sites.json"), encoding="utf-8"))
state = json.load(open(os.path.join(HERE, "state.json"), encoding="utf-8"))
susp = json.load(open(os.path.join(HERE, "suspicious.json"), encoding="utf-8")) if os.path.exists(os.path.join(HERE, "suspicious.json")) else {"flagged": []}
extra_state = json.load(open(os.path.join(HERE, "state2.json"), encoding="utf-8")) if os.path.exists(os.path.join(HERE, "state2.json")) else {}

BAD_HEAD = re.compile(
    r"无法访问此网站|this site can.?t be reached|err_connection|err_name_not_resolved|err_timed_out|dns_probe|"
    r"access blocked|access denied|attention required|just a moment|checking your browser|verify you are human|请稍候|正在检查|"
    r"this page isn.?t working|page not found|404 not found|there isn.?t a github pages site|"
    r"undergoing maintenance|be right back|temporarily unavailable|维护中|站点升级|we.ll be back", re.I)
BAD_TITLE = re.compile(
    r"^(404|403|500|502|503|error|not found|access blocked|access denied|just a moment|attention required|请稍候|无法访问|网页走丢|this site can|"
    r"502 bad gateway|site not found|page not found|welcome to nginx|index of)", re.I)
LOADER_HEAD = re.compile(r"^\s*(loading|loading\.\.\.|0%|1\d%|2\d%|3\d%|4\d%|5\d%|6\d%|7\d%|8\d%|9\d%|100%)\s*$", re.I)
UNDER_CONSTRUCTION = re.compile(r"under construction|coming soon|即将上线|敬请期待", re.I)

flagset = set(susp.get("flagged", []))
tasks, seen = [], set()


def add(sid, url, wait, reason):
    if sid in seen or not url:
        return
    seen.add(sid)
    # 已经重拍成功过一次的不再排;重拍失败的也不再重试
    if sid in extra_state:
        return
    tasks.append({"id": sid, "url": url, "wait": wait, "reason": reason})


for s in sites:
    sid, url = s["id"], s["网址"]
    st = state.get(url)
    if not st:
        add(sid, url, 8000, "not captured yet")
        continue
    title, head = (st.get("title") or "").strip(), (st.get("head") or "").strip()
    if st.get("status") != "ok":
        add(sid, url, 9000, f"status {st.get('status')}: {st.get('error', '')[:60]}")
        continue
    if BAD_HEAD.search(head) or BAD_TITLE.search(title):
        add(sid, url, 9000, "bad page evidence")
        continue
    if LOADER_HEAD.search(head) or UNDER_CONSTRUCTION.search(head + " " + title):
        add(sid, url, 11000, "loader / holding page")
        continue
    if len(head) < 60 and not st.get("description"):
        add(sid, url, 9000, "almost empty text")
        continue
    if sid in flagset:
        add(sid, url, 8000, "flat image")

json.dump(tasks, open(os.path.join(HERE, "extra.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(f"extra tasks: {len(tasks)}")
reasons = {}
for t in tasks:
    k = t["reason"].split(":")[0]
    reasons[k] = reasons.get(k, 0) + 1
print(reasons)
