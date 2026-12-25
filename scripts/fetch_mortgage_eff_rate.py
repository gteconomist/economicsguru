#!/usr/bin/env python3
"""
Keep data/historical/mortgage_eff_rate.csv current from BEA's public table
"Mortgage Interest Paid, Owner- and Tenant-Occupied Residential Housing"
(line 2: effective rate of interest on mortgage debt outstanding, %).

Why this exists
---------------
The Golden Handcuff chart's effective-rate line was a hand-fed MONTHLY seed
that stopped at March 2026 -- no free monthly source exists. BEA publishes the
same series QUARTERLY in its "Additional Tables" (https://www.bea.gov/national/
supplementary -> iTable table 6082), revised with each GDP release. This
script pulls that table and extends the monthly CSV past the seed:

  * rows through SEED_END (2026-03) are the original monthly values, untouched;
  * each later quarter's BEA value is placed on the quarter's LAST month
    (Q2 -> June, Q3 -> September, ...);
  * the months in between are straight-line fill.

So the line lags by roughly three to four months (BEA's quarterly cadence),
and the interpolated months are estimates, not published numbers.

The table is not in BEA's keyed API, so this reads the same JSON endpoint the
iTable web page uses (no key, no cookies). Fetched quarters are upserted into
data/historical/mortgage_eff_rate_quarterly.csv, which is the durable record:
if BEA ever stops answering GitHub runners, add one line per quarter to that
file by hand and the monthly CSV rebuilds from it on the next run.

Must run BEFORE fetch_housing_mortgage_activity.py, which reads the monthly CSV.
Stdlib only. Exits 0 even when the fetch fails (the committed CSVs ride through).
"""

import csv
import datetime as dt
import json
import sys
import time
from pathlib import Path
from urllib import error, request

REPO_ROOT     = Path(__file__).resolve().parents[1]
MONTHLY_CSV   = REPO_ROOT / "data" / "historical" / "mortgage_eff_rate.csv"
QUARTERLY_CSV = REPO_ROOT / "data" / "historical" / "mortgage_eff_rate_quarterly.csv"

# Last month of the original hand-fed monthly seed. Everything after this is
# rebuilt from the quarterly file on every run (BEA revises recent quarters).
SEED_END = "2026-03-01"

BEA_ITABLE_URL = "https://apps.bea.gov/iTable/core/data/app/GetStep"
BEA_TABLE_ID   = "6082"
ROW_LABEL      = "effective rate of interest on mortgage debt outstanding"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; economicsguru.com data refresh; +https://economicsguru.com/about/)",
    "Accept": "application/json,*/*",
    "Accept-Language": "en-US,en;q=0.9",
    "Content-Type": "application/json",
    "Origin": "https://apps.bea.gov",
    "Referer": "https://apps.bea.gov/iTable/",
}


# ---------- BEA ----------
def _post_json(payload, retries=3, timeout=60):
    last = None
    for attempt in range(retries):
        try:
            req = request.Request(BEA_ITABLE_URL, data=json.dumps(payload).encode(),
                                  headers=HEADERS, method="POST")
            with request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode("utf-8", "replace"))
        except (error.HTTPError, error.URLError, TimeoutError, ValueError) as e:
            last = e
            wait = 2 ** attempt
            print(f"    retry {attempt + 1} after {wait}s ({type(e).__name__}: {e})", file=sys.stderr)
            time.sleep(wait)
    raise RuntimeError(f"BEA iTable fetch failed after {retries} attempts: {last}")


def fetch_bea_quarterly(first_year, last_year):
    """Return ({'YYYYQn': rate}, description) from the iTable JSON."""
    payload = {"appid": 19, "stepnum": 3, "data": [
        ["nipa_table_list", BEA_TABLE_ID], ["categories", "Survey"],
        ["First_Year", str(first_year)], ["Last_Year", str(last_year)],
        ["Scale", "-9"], ["Series", "Q"]]}
    step = _post_json(payload)
    prompt = json.loads(step["Prompts"][0]["PromtData"])   # sic: BEA's spelling
    table = prompt["Table"]
    if isinstance(table, str):
        table = json.loads(table)
    rows = [[(c.get("CV") or "").strip() for c in row] for row in table["Data_Rows"]]
    if len(rows) < 3:
        raise RuntimeError("BEA table: fewer rows than expected")
    years, quarters = rows[0], rows[1]
    rate_row = next((r for r in rows[2:] if len(r) > 1 and ROW_LABEL in r[1].lower()), None)
    if rate_row is None:
        raise RuntimeError("BEA table: effective-rate row not found (table layout changed?)")
    out = {}
    for y, q, cell in zip(years, quarters, rate_row):
        if not (y.isdigit() and len(y) == 4 and q in ("Q1", "Q2", "Q3", "Q4")):
            continue
        try:
            v = float(cell.replace(",", ""))
        except ValueError:
            continue
        if not 1.0 <= v <= 20.0:
            raise RuntimeError(f"BEA table: implausible rate {v} for {y}{q}")
        out[f"{y}{q}"] = v
    if not out:
        raise RuntimeError("BEA table: no quarterly values parsed")
    return out, table.get("Description", "")


# ---------- CSV helpers ----------
def load_quarterly():
    out = {}
    if QUARTERLY_CSV.exists():
        with QUARTERLY_CSV.open(newline="") as f:
            for row in csv.DictReader(f):
                q, v = (row.get("quarter") or "").strip(), (row.get("effective_rate") or "").strip()
                if q and v:
                    try:
                        out[q] = float(v)
                    except ValueError:
                        pass
    return out


def write_quarterly(qs):
    lines = ["quarter,effective_rate"] + [f"{q},{qs[q]:.3f}" for q in sorted(qs)]
    QUARTERLY_CSV.write_text("\n".join(lines) + "\n")


def load_monthly():
    out = []
    with MONTHLY_CSV.open(newline="") as f:
        for row in csv.DictReader(f):
            d, v = (row.get("date") or "").strip(), (row.get("effective_rate") or "").strip()
            if d and v:
                out.append((d, float(v)))
    return sorted(out)


def _q_end_month(q):
    """'2026Q2' -> '2026-06-01'."""
    return f"{q[:4]}-{int(q[5]) * 3:02d}-01"


def _next_q(q):
    y, n = int(q[:4]), int(q[5])
    return f"{y + 1}Q1" if n == 4 else f"{y}Q{n + 1}"


def _add_months(d, n):
    y, m = int(d[:4]), int(d[5:7]) + n
    y, m = y + (m - 1) // 12, (m - 1) % 12 + 1
    return f"{y}-{m:02d}-01"


def build_tail(seed_last, quarterly):
    """Monthly rows after the seed: quarter-end anchors + straight-line fill.
    Only CONTIGUOUS quarters after the seed are used, so a missing quarter can
    never be papered over with a six-month interpolation."""
    seed_q = f"{seed_last[0][:4]}Q{(int(seed_last[0][5:7]) - 1) // 3 + 1}"
    tail, prev = [], seed_last
    q = _next_q(seed_q)
    while q in quarterly:
        anchor = (_q_end_month(q), quarterly[q])
        step = (anchor[1] - prev[1]) / 3.0
        for i in (1, 2):
            tail.append((_add_months(prev[0], i), round(prev[1] + step * i, 4)))
        tail.append((anchor[0], round(anchor[1], 4)))
        prev, q = anchor, _next_q(q)
    return tail


# ---------- main ----------
def main():
    monthly = load_monthly()
    seed = [(d, v) for d, v in monthly if d <= SEED_END]
    if not seed or seed[-1][0] != SEED_END:
        print(f"ERROR: monthly seed does not end at {SEED_END}; leaving CSV untouched", file=sys.stderr)
        return 0
    seed_q = f"{SEED_END[:4]}Q{(int(SEED_END[5:7]) - 1) // 3 + 1}"

    quarterly = load_quarterly()
    this_year = dt.date.today().year
    fetched = None
    # Asking for a year BEA has no data for yet (early January) can error, so
    # fall back to last year before giving up.
    for last_year in (this_year, this_year - 1):
        try:
            fetched, desc = fetch_bea_quarterly(int(SEED_END[:4]), last_year)
            print(f"  BEA table 6082: {len(fetched)} quarters ({min(fetched)} -> {max(fetched)}). {desc}",
                  file=sys.stderr)
            break
        except Exception as e:  # noqa: BLE001
            print(f"  BEA fetch (through {last_year}) failed: {e}", file=sys.stderr)
    if fetched:
        new = {q: v for q, v in fetched.items() if q > seed_q}
        if new != {q: quarterly.get(q) for q in new}:
            quarterly.update(new)
            write_quarterly(quarterly)
            print(f"  quarterly CSV updated ({len(quarterly)} quarters, latest {max(quarterly)})", file=sys.stderr)
    else:
        print("  using committed quarterly CSV as-is", file=sys.stderr)

    rebuilt = seed + build_tail(seed[-1], quarterly)
    if len(rebuilt) < len(monthly):
        # The quarterly file is behind the monthly CSV (e.g. it was not
        # committed after an earlier run) and BEA did not answer this run.
        # Never shorten the published series.
        print(f"  quarterly record is behind the monthly CSV; leaving it untouched "
              f"(latest {monthly[-1][0]} = {monthly[-1][1]})", file=sys.stderr)
    elif rebuilt != monthly:
        lines = ["date,effective_rate"] + [f"{d},{v:.4f}" for d, v in rebuilt]
        MONTHLY_CSV.write_text("\n".join(lines) + "\n")
        print(f"  monthly CSV rewritten: {len(rebuilt)} rows, latest {rebuilt[-1][0]} = {rebuilt[-1][1]}",
              file=sys.stderr)
    else:
        print(f"  monthly CSV unchanged (latest {monthly[-1][0]} = {monthly[-1][1]})", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
