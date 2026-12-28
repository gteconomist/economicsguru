#!/usr/bin/env python3
"""
Fetch GDP / GDP components / real corporate profits / productivity / GDI
data and write a normalized payload to data/gdp.json.

Sources
-------
  BEA NIPA T10101  Real GDP, % change at annual rate, quarterly (headline).
  BEA NIPA T10102  Contributions to % change in real GDP (component bars).
  BEA NIPA T11200  National income, line 13 (A051RC) = corporate profits with
                   IVA and CCAdj (nominal $bn, SAAR).
  FRED  GDPC1               Real GDP, $bn, SAAR (for YoY).
  FRED  A261RX1Q020SBEA     Real GDI, $bn, SAAR (for GDP-vs-GDI YoY chart).
  FRED  GDPDEF              GDP price deflator, index 2017=100 (deflator + KPI).
  BLS   PRS85006092         Non-farm business productivity, % change at annual
                            rate (productivity bars).
  BLS   PRS30006092         Manufacturing productivity, % change at annual rate
                            (productivity bars).
  FRED  Y034RY2Q224SBEA     Contribution to real GDP growth, pp: information
                            processing equipment (NIPA T1.5.2).
  FRED  B985RY2Q224SBEA     Contribution, pp: software (IPP).
  FRED  DPCERY2Q224SBEA     Contribution, pp: personal consumption expenditures.
  FRED  DSERRY2Q224SBEA     Contribution, pp: PCE services.
        -> "AI-Related Investment vs. Consumer Spending" chart (gdp-ai-contrib).
           BEA publishes no data-center line, so data-center structures are
           not included (they sit inside "office" in NIPA structures detail).

Environment variables (all required):
  BEA_API_KEY     register at https://apps.bea.gov/API/signup/
  FRED_API_KEY    register at https://fredaccount.stlouisfed.org/apikeys
  BLS_API_KEY     register at https://data.bls.gov/registrationEngine/
"""

import os
import json
import sys
import math
import time
import datetime as dt
from pathlib import Path
from urllib import request, parse, error

REPO_ROOT = Path(__file__).resolve().parents[1]
OUT_PATH  = REPO_ROOT / "data" / "gdp.json"

# History window — quarters. ~25 yr at quarterly = 100 q.
START_YEAR = dt.date.today().year - 25


# ------------------------------------------------------------- HTTP helper

def _open_json(req, label, attempts=4):
    """GET/POST and parse JSON, retrying transient failures.

    Added 2026-12-28: three runs in a row died on a bare "HTTP Error 503"
    with no hint of which source (BEA, FRED or BLS) returned it, and a single
    503 was enough to drop the whole GDP refresh. Now a 5xx/429 or a network
    error is retried with a pause (3s, 8s, 15s), and the final error names
    the source so the log says where to look.
    """
    waits = [3, 8, 15]
    last = None
    for i in range(attempts):
        try:
            with request.urlopen(req, timeout=60) as r:
                return json.loads(r.read())
        except error.HTTPError as e:
            last = e
            if e.code not in (429, 500, 502, 503, 504):
                break
        except (error.URLError, TimeoutError, ValueError) as e:
            last = e
        if i < attempts - 1:
            print(f"  {label}: {last} -- retry {i + 1}/{attempts - 1}",
                  file=sys.stderr)
            time.sleep(waits[min(i, len(waits) - 1)])
    raise RuntimeError(f"{label}: {last}")


# ---------------------------------------------------------------- BEA helpers

def _bea_get(table, freq="Q"):
    key = os.environ.get("BEA_API_KEY")
    if not key:
        raise RuntimeError("BEA_API_KEY env var is not set.")
    # BEA NIPA returns intermittent 500s for Year=ALL on larger tables.
    # Send an explicit year list instead -- same data, no server-side blow-up.
    end_year = dt.date.today().year
    years = ",".join(str(y) for y in range(START_YEAR, end_year + 1))
    params = {
        "UserID": key, "method": "GetData",
        "datasetname": "NIPA", "TableName": table,
        "Frequency": freq, "Year": years, "ResultFormat": "JSON",
    }
    url = "https://apps.bea.gov/api/data/?" + parse.urlencode(params)
    payload = _open_json(url, f"BEA {table}")
    res = payload.get("BEAAPI", {}).get("Results", {})
    if "Error" in res:
        raise RuntimeError(f"BEA API error on {table}: {res['Error']}")
    if "Data" not in res:
        raise RuntimeError(f"Unexpected BEA payload on {table}: {list(res.keys())}")
    return res["Data"]


def _bea_pick(rows, series_code, line_number=None):
    """Return [(year, q, float)] sorted ascending for a single series code.

    BEA repeats some series codes across multiple line numbers within the same
    table (e.g. T11200 puts A051RC on both L13 and L41). Dedupe by (year, q)
    so the same period only appears once. If line_number is supplied, restrict
    to rows from that line; otherwise keep the first occurrence per period.
    """
    seen = {}
    for r in rows:
        if r.get("SeriesCode") != series_code:
            continue
        if line_number is not None and r.get("LineNumber") != str(line_number):
            continue
        per = r.get("TimePeriod", "")
        if "Q" not in per:
            continue
        try:
            y_str, q_str = per.split("Q")
            y, q = int(y_str), int(q_str)
            v = float(r["DataValue"].replace(",", ""))
        except (ValueError, KeyError, AttributeError):
            continue
        if y < START_YEAR:
            continue
        seen.setdefault((y, q), v)
    return sorted([(y, q, v) for (y, q), v in seen.items()])


# --------------------------------------------------------------- FRED helpers

def _fred_obs(series_id):
    key = os.environ.get("FRED_API_KEY")
    if not key:
        raise RuntimeError("FRED_API_KEY env var is not set.")
    params = {
        "series_id": series_id, "api_key": key,
        "file_type": "json", "observation_start": f"{START_YEAR}-01-01",
    }
    url = "https://api.stlouisfed.org/fred/series/observations?" + parse.urlencode(params)
    payload = _open_json(url, f"FRED {series_id}")
    out = []
    for o in payload.get("observations", []):
        if o.get("value") in (".", "", None):
            continue
        d = dt.date.fromisoformat(o["date"])
        q = (d.month - 1) // 3 + 1
        out.append((d.year, q, float(o["value"])))
    out.sort()
    return out


# ---------------------------------------------------------------- BLS helpers

def _bls_get(series_ids):
    key = os.environ.get("BLS_API_KEY")
    if not key:
        raise RuntimeError("BLS_API_KEY env var is not set.")
    # BLS v2 caps each call at 20 years even with a registered key, so make
    # sure we don't silently truncate by asking for more than that.
    end_year = dt.date.today().year
    start_year = max(START_YEAR, end_year - 19)
    body = {
        "seriesid": list(series_ids),
        "startyear": str(start_year),
        "endyear":   str(end_year),
        "registrationkey": key,
    }
    req = request.Request(
        "https://api.bls.gov/publicAPI/v2/timeseries/data/",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json"},
    )
    payload = _open_json(req, "BLS " + ",".join(series_ids))
    if payload.get("status") != "REQUEST_SUCCEEDED":
        raise RuntimeError(f"BLS error: {payload.get('message')}")

    # BLS returns REQUEST_SUCCEEDED with EMPTY series data in several
    # situations -- most importantly when a database is locked ahead of an
    # embargoed release ("Database is locked for Series ..."), and when the
    # request quota for that key is exhausted. Checking only `status` lets
    # that empty result flow downstream, where the script dies on an opaque
    # IndexError, writes nothing, and turns the step red.
    #
    # Raising RuntimeError here instead routes into the FETCH FAILED handler
    # at the bottom of this file, which exits 0 and lets the previous good
    # JSON ride forward. That is the intended behaviour for a transient source
    # outage -- and scripts/check_freshness.py is what notices if it stops
    # being transient.
    _msgs = " ".join(str(m) for m in (payload.get("message") or []))
    _low  = _msgs.lower()
    # ONLY these two are fatal. "No Data Available for Series X Year: 2002" is
    # a routine per-year notice BLS emits for years outside a series' range --
    # it arrives alongside plenty of good data, and treating it as fatal broke
    # PPI and labor for four runs on 2026-08-12. The real emptiness test is the
    # one below, after the rows are parsed.
    for _needle in ("is locked", "threshold"):
        if _needle in _low:
            raise RuntimeError(f"BLS returned no usable data: {_msgs}")

    out = {}
    for s in payload["Results"]["series"]:
        sid = s["seriesID"]
        rows = []
        for d in s.get("data", []):
            if d.get("period", "").startswith("Q") and d.get("period") != "Q05":
                rows.append((int(d["year"]), int(d["period"][1:]), float(d["value"])))
        rows.sort()
        out[sid] = rows
    if not any(rows for rows in out.values()):
        raise RuntimeError(
            "BLS returned REQUEST_SUCCEEDED but every series came back empty "
            f"(message: {_msgs or 'none'})")
    return out


# --------------------------------------------------- shaping / math utilities

def _label(y, q):
    return f"{y}Q{q}"


def values(rows, decimals=2):
    return [[_label(y, q), round(v, decimals)] for (y, q, v) in rows]


def yoy(rows, decimals=2):
    by = {(y, q): v for (y, q, v) in rows}
    out = []
    for (y, q, v) in rows:
        prev = by.get((y - 1, q))
        if prev is not None and prev != 0:
            out.append([_label(y, q), round((v / prev - 1) * 100, decimals)])
    return out


def qoq_annualized(rows, decimals=2):
    """(level_t / level_t-1) ^ 4 - 1, in percent."""
    out = []
    for i in range(1, len(rows)):
        y, q, v = rows[i]
        py, pq, pv = rows[i - 1]
        if pv > 0 and v > 0:
            ann = (math.pow(v / pv, 4) - 1) * 100
            out.append([_label(y, q), round(ann, decimals)])
    return out


def kpi_from_pairs(pairs, decimals=2):
    if not pairs:
        return {"value": None, "delta": None, "label": None}
    last_label, last_val = pairs[-1]
    prev_val = pairs[-2][1] if len(pairs) >= 2 else None
    delta = round(last_val - prev_val, decimals) if prev_val is not None else None
    return {"value": round(last_val, decimals), "delta": delta, "label": last_label}


# ----------------------------------------------------------------------- main

def main():
    today = dt.date.today()

    # 1. BEA T10101 — real GDP % change at annual rate (headline bar).
    t10101 = _bea_get("T10101")
    gdp_qoq_ann = _bea_pick(t10101, "A191RL")  # already SAAR % change

    # 2. BEA T10102 — contributions to % change in real GDP (component bars).
    t10102 = _bea_get("T10102")
    contrib = {
        "gdp":         _bea_pick(t10102, "A191RL"),
        "pce":         _bea_pick(t10102, "DPCERY"),
        "investment":  _bea_pick(t10102, "A006RY"),
        "net_exports": _bea_pick(t10102, "A019RY"),
        "government":  _bea_pick(t10102, "A822RY"),
    }

    # 3. BEA T11200 — corporate profits with IVA & CCAdj (line 13, A051RC).
    t11200 = _bea_get("T11200")
    # Line 13 of T11200 is "Corporate profits with IVA & CCAdj". The same
    # series code reappears at line 41 in some vintages — pin to L13.
    corp_profits_nom = _bea_pick(t11200, "A051RC", line_number=13)

    # 4. FRED — Real GDP, Real GDI, GDP price deflator.
    real_gdp_level = _fred_obs("GDPC1")
    real_gdi_level = _fred_obs("A261RX1Q020SBEA")
    gdp_deflator   = _fred_obs("GDPDEF")

    # 4b. FRED — contributions to real GDP growth for the AI-investment chart.
    # Best-effort: one bad series leaves an empty list, and the resilience
    # merge at the end keeps last run's values instead of blanking the chart.
    ai_ids = {"info_equipment": "Y034RY2Q224SBEA", "software": "B985RY2Q224SBEA",
              "pce": "DPCERY2Q224SBEA", "pce_services": "DSERRY2Q224SBEA"}
    ai_contrib = {}
    for key, sid in ai_ids.items():
        try:
            ai_contrib[key] = values(_fred_obs(sid))
        except Exception as e:  # noqa: BLE001
            print(f"  WARN {sid} ({key}) failed: {e}", file=sys.stderr)
            ai_contrib[key] = []

    # 5. BLS productivity — already published as % change at annual rate.
    bls = _bls_get(["PRS85006092", "PRS30006092"])
    prod_nfb = bls.get("PRS85006092", [])
    prod_mfg = bls.get("PRS30006092", [])

    # ---- derived series -----------------------------------------------------

    # Real corporate profits = nominal / (deflator/100); then QoQ annualized.
    deflator_by_q = {(y, q): v for (y, q, v) in gdp_deflator}
    real_profits_level = []
    for (y, q, v) in corp_profits_nom:
        d = deflator_by_q.get((y, q))
        if d:
            real_profits_level.append((y, q, v / (d / 100.0)))
    profits_qoq_ann = qoq_annualized(real_profits_level)
    profits_yoy     = yoy(real_profits_level)

    # GDP / GDI YoY % change.
    gdp_yoy = yoy(real_gdp_level)
    gdi_yoy = yoy(real_gdi_level)

    # GDP price deflator YoY (KPI).
    deflator_yoy = yoy(gdp_deflator)

    # Productivity series (BLS already gives QoQ annualized %).
    prod_nfb_pairs = values(prod_nfb)
    prod_mfg_pairs = values(prod_mfg)

    # ---- assemble payload ---------------------------------------------------

    out = {
        # Chart 1 — GDP bar (QoQ annualized %, headline).
        "gdp_qoq_ann": values(gdp_qoq_ann),

        # Chart 2 — components contributions (stacked bar, sums to GDP).
        "components": {
            "gdp":         values(contrib["gdp"]),
            "pce":         values(contrib["pce"]),
            "investment":  values(contrib["investment"]),
            "net_exports": values(contrib["net_exports"]),
            "government":  values(contrib["government"]),
        },

        # Chart 3 — real corporate profits, QoQ annualized %.
        "profits_qoq_ann": profits_qoq_ann,

        # Chart 4 — productivity (NF business + Manufacturing, grouped bars).
        "productivity": {
            "nfb": prod_nfb_pairs,
            "mfg": prod_mfg_pairs,
        },

        # Chart 5 — GDP vs GDI YoY % change (two lines).
        "gdp_yoy": gdp_yoy,
        "gdi_yoy": gdi_yoy,

        # Chart 6 — AI-related investment vs consumer spending, pp contributions.
        "ai_contrib": ai_contrib,

        # Extra series for KPIs / CSV downloads.
        "profits_yoy":          profits_yoy,
        "real_profits_level":   values(real_profits_level, 1),
        "real_gdp_level":       values(real_gdp_level, 1),
        "real_gdi_level":       values(real_gdi_level, 1),
        "deflator_yoy":         deflator_yoy,
    }

    # KPI strip (6 cards). Each: { value, delta, label }.
    out["kpis"] = {
        "gdp_qoq_ann":     kpi_from_pairs(out["gdp_qoq_ann"]),
        "gdp_yoy":         kpi_from_pairs(gdp_yoy),
        "gdi_yoy":         kpi_from_pairs(gdi_yoy),
        "profits_qoq_ann": kpi_from_pairs(profits_qoq_ann),
        "productivity":    kpi_from_pairs(prod_nfb_pairs),  # NFB headline
        "deflator_yoy":    kpi_from_pairs(deflator_yoy),
    }

    out["latest_label"] = out["gdp_qoq_ann"][-1][0] if out["gdp_qoq_ann"] else None
    out["build_time"]   = dt.datetime.utcnow().isoformat(timespec="seconds") + "Z"

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    # --- Resilience: never let a partial fetch blank out a chart. If some
    # series failed this run (e.g. an upstream API rate-limit/429), keep the
    # previously published values for any series that came back empty, rather
    # than overwriting them with []. Only ever fills empties/null KPIs from the
    # prior file; never replaces freshly fetched data, build_time, or notices.
    try:
        if OUT_PATH.exists():
            _prior = json.loads(OUT_PATH.read_text())

            def _merge_preserve(new, old):
                if isinstance(new, dict) and isinstance(old, dict):
                    for _k, _v in new.items():
                        if _k in old:
                            new[_k] = _merge_preserve(_v, old[_k])
                    return new
                if isinstance(new, list):
                    return old if (not new and isinstance(old, list) and old) else new
                return new  # scalars: always keep THIS run's value (incl. None notice)

            out = _merge_preserve(out, _prior)
            if isinstance(_prior.get("kpis"), dict) and isinstance(out.get("kpis"), dict):
                for _k, _kp in out["kpis"].items():
                    if isinstance(_kp, dict) and _kp.get("value") is None:
                        _pk = _prior["kpis"].get(_k)
                        if isinstance(_pk, dict) and _pk.get("value") is not None:
                            out["kpis"][_k] = _pk
            print("  resilience: preserved prior values for series/KPIs that failed this run",
                  file=sys.stderr)
    except Exception as _e:
        print(f"  WARN resilience merge skipped: {_e}", file=sys.stderr)

    OUT_PATH.write_text(json.dumps(out, indent=2))
    print(
        f"Wrote {OUT_PATH} ({OUT_PATH.stat().st_size} bytes); "
        f"latest={out['latest_label']}; "
        f"GDP QoQ ann={out['kpis']['gdp_qoq_ann']}; "
        f"profits QoQ ann={out['kpis']['profits_qoq_ann']}; "
        f"NFB productivity={out['kpis']['productivity']}"
    )


if __name__ == "__main__":
    try:
        main()
    except (error.URLError, RuntimeError) as e:
        print(f"FETCH FAILED: {e}", file=sys.stderr)
        sys.exit(1)
