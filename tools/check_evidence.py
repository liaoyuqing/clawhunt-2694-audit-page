#!/usr/bin/env python3
"""独立校验交付证据：截图、事件日志、状态日志。

不依赖被测应用的任何脚本，只读产物本身：
  - docs/screenshots/*.png 的尺寸、非空白程度、互不相同
  - evidence/ac-events.json 的断言数量与结果
  - evidence/ac-states.log 的汇总行
退出码 0 表示全部通过。
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "docs" / "screenshots"
EVID = ROOT / "evidence"

EXPECTED_SHOTS = [
    "au-list", "au-filter", "au-expand", "au-export", "au-integrity",
    "au-loading", "au-empty", "au-error", "au-forbidden",
]
EXPECTED_EVENTS = [
    "list.headers", "list.calls", "list.rows",
    "filter.lastQuery.actor", "filter.lastQuery.actions", "filter.lastQuery.target",
    "filter.lastQuery.sensitivity", "filter.url", "filter.rows",
    "expand.detailCalls", "expand.diffText", "expand.cache",
    "export.disabledWhenEmpty", "export.enabledWhenFilled", "export.submitted",
    "export.approvalRow", "export.duplicate409",
    "integrity.anomaly",
    "state.empty", "state.loading", "state.error", "state.errorRetry",
    "forbidden.code", "forbidden.noListRequest",
] + ["shot:" + n for n in EXPECTED_SHOTS]

failures = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" " + str(detail)) if detail else ""))
    if not ok:
        failures.append(name)


def png_size(path):
    from PIL import Image
    with Image.open(path) as im:
        return im.size, im.mode


def png_variance(path):
    """粗略判断截图不是纯色空白页：缩放成 32x20 后看像素极差。"""
    from PIL import Image
    with Image.open(path) as im:
        small = im.convert("L").resize((32, 20))
        hist = small.histogram()
    used = [i for i, c in enumerate(hist) if c]
    return used[-1] - used[0]


def main():
    check("shots.dir", SHOTS.is_dir(), str(SHOTS))
    hashes = {}
    for name in EXPECTED_SHOTS:
        f = SHOTS / (name + ".png")
        if not f.is_file():
            check("shot." + name, False, "missing")
            continue
        size, mode = png_size(f)
        spread = png_variance(f)
        hashes[name] = f.stat().st_size
        check("shot." + name, size == (2880, 1800) and spread > 40, "%s %s spread=%d bytes=%d" % (size, mode, spread, f.stat().st_size))
    check("shots.distinct", len(set(hashes.values())) == len(hashes), "%d unique sizes" % len(set(hashes.values())))

    ev_file = EVID / "ac-events.json"
    check("evidence.json.exists", ev_file.is_file())
    if ev_file.is_file():
        data = json.loads(ev_file.read_text(encoding="utf-8"))
        names = [e["name"] for e in data["events"]]
        check("evidence.json.total", data["total"] == len(data["events"]) == len(EXPECTED_EVENTS), data["total"])
        check("evidence.json.allPass", data["failed"] == 0, "failed=%d" % data["failed"])
        check("evidence.json.passed", data["passed"] == len(EXPECTED_EVENTS), data["passed"])
        check("evidence.json.coverage", [n for n in EXPECTED_EVENTS if n not in names] == [], [n for n in EXPECTED_EVENTS if n not in names])
        check("evidence.json.noFatal", not any(e["name"] == "fatal" for e in data["events"]))

    log_file = EVID / "ac-states.log"
    check("evidence.log.exists", log_file.is_file())
    if log_file.is_file():
        lines = [l for l in log_file.read_text(encoding="utf-8").splitlines() if l.strip()]
        fails = [l for l in lines if l.startswith("FAIL")]
        summary = [l for l in lines if l.startswith("SUMMARY")]
        check("evidence.log.noFail", fails == [], fails[:2])
        check("evidence.log.summary", bool(summary) and "%d/%d passed" % (len(EXPECTED_EVENTS), len(EXPECTED_EVENTS)) in summary[0], summary)

    if failures:
        print("RESULT: FAILED %d check(s): %s" % (len(failures), ", ".join(failures)))
        return 1
    print("RESULT: ALL CHECKS PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())