#!/usr/bin/env python3
"""
Fetch Fitch Ratings' U.S. Auto ABS 60+ day delinquency indices (prime, subprime).

Source
------
Fitch's Auto Indices page (fitchratings.com/structured-finance/abs/auto-indices)
draws its charts from Infogram embeds, and an Infogram embed page carries the
chart's full data table inline as `window.infographicData = {...}`. That table
is the entire history (Jan 1994 onward, monthly, both series), and it is what
the page's non-working "Download Data" button would have handed over. No login,
no API key: a plain GET of the embed URL.

    https://e.infogram.com/rwr-abs-us-auto-indices-auto-loan-60-delinquency2-1hxj48mje7vk52v

The embed id is stable (it is the chart Fitch updates in place each month). If
Fitch ever republishes under a new id, this script finds nothing, logs it, and
leaves the CSV untouched; the new id is in the page's <iframe src> list.

Dating convention
-----------------
Fitch labels each reading by INDEX month, one month after the collection
period it covers ("Jan-2026" covers December 2025 collections). The CSV keeps
Fitch's labels as-is.

Restatements
------------
Fitch revised the index methodology with the July 2026 release and restated
history back to Jan 2004 (moves of up to ~0.9 pp on subprime). Because the
embed always carries the current vintage, this script REPLACES the whole CSV
on every successful run rather than appending -- so a future restatement
flows through automatically.

Guards (fail CLOSED -- any doubt leaves the CSV untouched)
---------------------------------------------------------
* Header must be exactly ["", "Prime", "Subprime"] (any case).
* Must parse >= 380 rows of consecutive months starting 1994-01.
* Subprime in 0.1%-15%, prime in 0.05%-3%, every row.
* The newest month must not be OLDER than the CSV's current newest month.

Output
------
data/historical/fitch_auto_abs_delinquency.csv (month, prime, subprime; percent
units, 0.35 = 0.35%). fetch_consumer.py reads it into data/consumer.json
(`auto_abs` block), so this must run BEFORE fetch_consumer.py in the workflow.
"""

import csv
import datetime as dt
import json
import re
import sys
from pathlib import Path
from urllib import request

REPO_ROOT = Path(__file__).resolve().parents[1]
CSV_PATH = REPO_ROOT / "data" / "historical" / "fitch_auto_abs_delinquency.csv"
COLS = ["prime", "subprime"]

EMBED_URL = ("https://e.infogram.com/"
             "rwr-abs-us-auto-indices-auto-loan-60-delinquency2-1hxj48mje7vk52v"
             "?src=embed")
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")

RANGE = {"subprime": (0.1, 15.0), "prime": (0.05, 3.0)}
MIN_ROWS = 380
MONTHS = {m: i + 1 for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}


def _get(url, timeout=40):
    req = request.Request(url, headers={"User-Agent": UA, "Accept": "text/html"})
    with request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def _infographic_json(html):
    i = html.find("window.infographicData")
    if i < 0:
        raise RuntimeError("window.infographicData not found in embed HTML")
    j = html.find("{", i)
    obj, _ = json.JSONDecoder().raw_decode(html[j:])
    return obj


def _first_table(node):
    """Depth-first search for the first [[cell,...],...] data sheet."""
    if isinstance(node, list):
        if node and isinstance(node[0], list) and node[0] and isinstance(node[0][0], list):
            return node[0]
        for v in node:
            t = _first_table(v)
            if t is not None:
                return t
    elif isinstance(node, dict):
        for v in node.values():
            t = _first_table(v)
            if t is not None:
                return t
    return None


def _cell(c):
    if c is None:
        return ""
    if isinstance(c, dict):
        c = c.get("value", "")
    return str(c if c is not None else "").strip()


def _parse_month(label):
    m = re.match(r"^([A-Za-z]{3})[a-z]*[-\s']?(\d{2,4})$", label.strip())
    if not m:
        return None
    mon = MONTHS.get(m.group(1).lower())
    yr = int(m.group(2))
    if yr < 100:
        yr += 1900 if yr >= 90 else 2000
    return f"{yr:04d}-{mon:02d}" if mon else None


def _pct(s):
    s = s.replace("%", "").replace(",", "").strip()
    return float(s) if s else None


def parse_table(tbl):
    """Return [(YYYY-MM, prime, subprime), ...] or raise."""
    hdr = [_cell(c).lower() for c in tbl[0]]
    if hdr[:3] != ["", "prime", "subprime"]:
        raise RuntimeError(f"unexpected header {hdr[:3]!r}")
    rows = []
    for r in tbl[1:]:
        if len(r) < 3:
            continue
        m = _parse_month(_cell(r[0]))
        p, s = _pct(_cell(r[1])), _pct(_cell(r[2]))
        if not m or p is None or s is None:
            continue
        for key, v in (("prime", p), ("subprime", s)):
            lo, hi = RANGE[key]
            if not (lo <= v <= hi):
                raise RuntimeError(f"{m} {key}={v} out of range")
        rows.append((m, p, s))
    if len(rows) < MIN_ROWS:
        raise RuntimeError(f"only {len(rows)} rows parsed (need {MIN_ROWS})")
    if rows[0][0] != "1994-01":
        raise RuntimeError(f"series starts {rows[0][0]}, expected 1994-01")
    for a, b in zip(rows, rows[1:]):
        ya, ma = int(a[0][:4]), int(a[0][5:])
        yb, mb = int(b[0][:4]), int(b[0][5:])
        if (yb * 12 + mb) - (ya * 12 + ma) != 1:
            raise RuntimeError(f"month gap between {a[0]} and {b[0]}")
    return rows


def _csv_latest():
    if not CSV_PATH.exists():
        return None, {}
    latest, data = None, {}
    with CSV_PATH.open() as f:
        for r in csv.DictReader(f):
            m = (r.get("month") or "").strip()
            if m:
                data[m] = (r.get("prime", ""), r.get("subprime", ""))
                latest = m if latest is None or m > latest else latest
    return latest, data


def _fmt(v):
    return f"{v:.2f}"


def main():
    print("Fetching Fitch auto ABS 60+ day delinquencies from Infogram embed...",
          file=sys.stderr)
    latest_csv, existing = _csv_latest()
    print(f"  CSV latest month: {latest_csv}", file=sys.stderr)
    try:
        html = _get(EMBED_URL)
        obj = _infographic_json(html)
        tbl = _first_table(obj.get("elements"))
        if tbl is None:
            raise RuntimeError("no data table in infographicData")
        rows = parse_table(tbl)
        print(f"  embed title: {obj.get('title')!r}, updatedAt={obj.get('updatedAt')}",
              file=sys.stderr)
    except Exception as e:
        print(f"  Fitch fetch failed: {e}; CSV unchanged", file=sys.stderr)
        return

    newest = rows[-1][0]
    if latest_csv and newest < latest_csv:
        print(f"  embed newest {newest} is older than CSV {latest_csv}; "
              f"CSV unchanged", file=sys.stderr)
        return

    new = {m: (_fmt(p), _fmt(s)) for m, p, s in rows}
    if new == existing:
        print(f"  Fitch: {len(rows)} rows, newest {newest} -- no change", file=sys.stderr)
        return

    added = [m for m in new if m not in existing]
    revised = [m for m in new if m in existing and new[m] != existing[m]]
    tmp = CSV_PATH.with_suffix(".csv.tmp")
    with tmp.open("w", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["month"] + COLS)
        for m, p, s in rows:
            w.writerow([m, _fmt(p), _fmt(s)])
    tmp.replace(CSV_PATH)
    print(f"  Fitch CSV CHANGED: {len(rows)} rows, newest {newest}; "
          f"added {added[:6]}{'...' if len(added) > 6 else ''}, "
          f"{len(revised)} revised", file=sys.stderr)


if __name__ == "__main__":
    main()
