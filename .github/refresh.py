"""Refresh the public marketing snapshot, never portfolio or account data.

Only values used by the site are extracted. The two published editions and
their slower reports can advance separately. Run from the repository root.
"""

import hashlib
import json
import math
import re
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from http.client import HTTPException
from pathlib import Path
from urllib.request import Request, urlopen

DATA = Path("house/research-data.js")
CHARTS = Path("house/market-data.js")
PAGES = [Path(p) / "index.html" for p in (".", "products", "games", "odyssey", "legion", "today")]
warnings = []
# HTTP, parsing and validation failures are isolated to the affected market or report.
FEED_ERRORS = (
    OSError,
    HTTPException,
    ValueError,
    LookupError,
    ArithmeticError,
    TypeError,
    AttributeError,
    StopIteration,
)


def require(ok):
    if not ok:
        raise ValueError("incomplete or inconsistent data")


def warn(scope, error):
    warnings.append(scope)
    print(f"::warning::Keeping the last verified {scope} ({type(error).__name__})")


def get(market, path=""):
    url = f"https://{market}.creamcheesehouse.com/{path}"
    for retry in range(3):
        try:
            with urlopen(
                Request(
                    url, headers={"User-Agent": "CreamCheeseHouse-website/1.0", "Cache-Control": "no-cache"}
                ),
                timeout=22,
            ) as r:
                require(r.status == 200 and r.geturl().split("/")[2] == market + ".creamcheesehouse.com")
                raw = r.read(25_000_001)
            require(len(raw) <= 25_000_000)
            if not path:
                raw = re.search(
                    rb'<script id="dtdata" type="application/json">(.*?)</script>', raw, re.DOTALL
                )[1]
            return json.loads(raw)
        except FEED_ERRORS:
            if retry == 2:
                raise
            time.sleep(2**retry)


def keep(obj, *keys):
    return {k: obj[k] for k in keys}


def fmt(d):
    require(isinstance(d, str))
    return datetime.strptime(d.replace("-", ""), "%Y%m%d").strftime("%Y%m%d")


def nums(*values):
    require(all(type(n) in (int, float) and math.isfinite(n) and abs(n) < 1e18 for n in values))


def ordered(days, n=2):
    require(len(days) >= n and days == sorted(set(days)))
    for day in days:
        fmt(day)


def clean(v):
    # The presentation templates render labels as HTML. Reject any markup.
    if isinstance(v, dict):
        for k, a in v.items():
            clean(k)
            clean(a)
    elif isinstance(v, list):
        for a in v:
            clean(a)
    elif isinstance(v, str):
        require(not re.search(r"[<>\x00-\x1f\u2028\u2029]", v) and len(v) < 1000 and v != "__proto__")
    elif type(v) not in (bool, type(None)):
        nums(v)


def read(path, variable):
    text = path.read_text("utf-8-sig")
    return json.loads(text.split("const " + variable + "=", 1)[1].strip().rstrip(";"))


def encode(variable, data):
    clean(data)
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    return "// Public KR and US editions. Dates are observation dates.\nconst " + variable + "=" + raw + ";\n"


def stock(t, name, src, doc, prev):

    kr = us = src
    if t.isnumeric():
        s = kr["stocks"][t]
        td = doc["td"]
        b = s["bs"]
        kdj = b["ser"]
        name = s["name"]
        bars = doc["dbars"]
        history = s["hist"][-60:]
        require([d[4:] for d, p in history] == kdj["d"])
        z = [td[k] for k in ["lo", "hi", "eq", "ote_lo", "ote_hi"]]
        vol = b["volr"]
        ma = {n: doc["tech"]["ma" + str(n)] for n in (20, 50, 200)}
        plan = keep(doc["plan"], "entry", "target", "stop")
        if "quote" in prev["plan"] and prev["days"][-1] == fmt(history[-1][0]):
            plan.update(keep(prev["plan"], "quote", "time"))
    else:
        doc = us["details"][t]
        ch = doc["chart"]["d"]
        td = doc["ict_td"]
        b = doc["fear"]
        kdj = ch["kdj"]
        bars = ch["bars"]
        history = [[fmt(r[0]), r[4]] for r in bars[-60:]]
        z = [ch[k] for k in ["lo", "hi", "eq", "f21", "f38"]]
        vol = round(b["volume"] / b["vol_mean"], 2)
        ma = {n: round(sum(row[4] for row in bars[-n:]) / n, 2) for n in (20, 50, 200)}
        # Same hierarchy as the published US ICT ladder: open simulation, strategy conditions, then swing references.
        pos = next(
            (r for r in us["paper"]["book"]["strats"]["ict"]["variants"]["base"]["open"] if r["t"] == t), None
        )
        strategy = next(r for r in us["strategies"] if r["id"] == "ict")
        info = next((r for r in strategy["rows"] if r["ticker"] == t), {}).get("detail", {})
        if pos:
            plan = keep(pos, "target", "stop")
        elif info.get("stop"):
            stop, ref = info["stop"], info["reference_close"]
            plan = {"target": ref + strategy["rule"]["target_r"] * (ref - stop), "stop": stop}
        else:
            ref = history[-1][1]
            plan = {"target": min(z[1], ref + 2 * (ref - z[0])), "stop": z[0], "derived": True}
    plan["ma"] = ma
    plan["zones"] = [[r.get("type", r.get("t")), r["lo"], r["hi"]] for r in td["valid"][:3]]
    n = len(kdj["j"]) - 60
    require(n >= 0 and len(bars) >= 15 and history[-1][1] == b["close"] and kdj["j"][-1] == b["j"])
    require([fmt(row[0]) for row in bars[-15:]] == [row[0] for row in history[-15:]])
    require([r[4] for r in bars[-15:]] == [r[1] for r in history[-15:]])
    require(all(isinstance(x, (int, float)) for x in kdj["j"][-60:] + kdj["w"][-60:] + z))
    ordered([d for d, p in history], 60)
    require(history[-1][0] >= prev["days"][-1] and z[0] < z[2] < z[1] and z[3] <= z[4])
    require(len(kdj["w"]) >= 60 and all(0 <= k - n < 60 for k in kdj["b"] + kdj["s"] if k >= n))
    nums(
        b["k"], b["d"], vol, b["low38"], *ma.values(), plan["target"], plan["stop"], *[p for d, p in history]
    )
    if "entry" in plan:
        nums(plan["entry"])
    for _, low, high in plan["zones"]:
        nums(low, high)
    for row in bars[-15:]:
        nums(*row[1:5])
    require(re.fullmatch(r"[가-힣A-Za-z0-9 .&()·-]{1,40}", name))
    return {
        "name": name,
        "code": t,
        "plan": plan,
        "grade": td["grade"],
        "days": [d for d, p in history],
        "price": [p for d, p in history],
        "vol": vol,
        "low38": b["low38"],
        "k": b["k"],
        "d": b["d"],
        "j": kdj["j"][-60:],
        "w": kdj["w"][-60:],
        "b": [x - n for x in kdj["b"] if x >= n],
        "s": [x - n for x in kdj["s"] if x >= n],
        "zone": z,
        "candles": [row[1:5] for row in bars[-15:]],
        "daily": td["struct"]["trend"],
        "h4": (td["struct_h4"] or {}).get("trend"),
    }


def fresh(day, old):
    require(fmt(day) >= fmt(old))
    return day


def update(scope, fn):
    try:
        data = fn()
        clean(data)
        return data
    except FEED_ERRORS as exc:
        warn(scope, exc)
        return None


def market(src, i, prev):
    session = fmt(src["meta"]["session"] if i else src["as_of"])
    fresh(session, prev["dates"][i])
    items = (src["strip"] if i else src["market"])["items"]
    keys = ["spy", "qqq"] if i else ["kospi", "kosdaq", "nasdaq", "sox"]
    rows = []
    for k, key in enumerate(keys):
        r = next(r for r in items if r["key"] == key)
        nums(r["value"], r["pct"], *r["spark"])
        require(len(r["spark"]) == 30 and min(r["spark"]) > 0 and abs(r["value"] - r["spark"][-1]) < 0.011)
        row = keep(r, "value", "pct", "spark")
        row["date"] = fmt(r["date"])
        if k < 2:
            require(row["date"] == session)
        rows.append(row)
    if i:
        hist = src["market_signal"]["markets"][0]["history"]
        days = [fmt(d["date"]) for d in hist[-30:]]
    else:
        days = [fmt(d[0]) for d in src["idx_ohlc"]["KOSPI"][-30:]]
        require(rows[2]["date"] == rows[3]["date"])
    ordered(days, 30)
    require(days[-1] == session)
    return [session, rows, days]


def signals(src, i, old):
    data = []
    if i:
        for m, key in zip(src["market_signal"]["markets"], ("SPX", "NDX")):
            require(m["id"] == key)
            data.append(
                [[fmt(r["date"]), round(r["pct20"], 1), round(r["pct200"], 1)] for r in m["history"][-60:]]
            )
    else:
        for key in ("KOSPI", "KOSDAQ"):
            a = src["regime"]["gate"][key]["series"]
            data.append([[fmt(r["d"]), round(r["b20"] * 100, 1), round(r["b200"] * 100, 1)] for r in a[-60:]])
    require(len(data) == 2 and data[0][-1][0] == data[1][-1][0])
    for j, a in enumerate(data):
        ordered([r[0] for r in a], 60)
        fresh(a[-1][0], old[2 * i + j][-1][0])
        require(all(0 <= v <= 100 for row in a for v in row[1:]))
    return data


def credit(src, old):
    c = src["credit"]
    days = c["days"]
    ordered(days, 121)
    fresh(days[-1], old["days"][-1])
    markets = []
    for key in ("kospi", "kosdaq"):
        row = keep(c[key], "credit", "idx", "ratio")
        for values in row.values():
            require(len(values) == len(days) and min(values) > 0)
            nums(*values)
        row["drop"] = [{"i": r["i"]} for r in c[key]["drop"]]
        require(all(type(r["i"]) is int and 0 <= r["i"] < len(days) for r in row["drop"]))
        markets.append(row)
    return {"days": days, "markets": markets}


def flows(src, old):
    a = [
        sorted([r for r in src["mflow"]["rows"] if r["mkt"] == m], key=lambda r: r["date"])[-60:]
        for m in ("KOSPI", "KOSDAQ")
    ]
    days = [r["date"] for r in a[0]]
    ordered(days, 60)
    fresh(days[-1], old["days"][-1])
    require(days == [r["date"] for r in a[1]])
    values = {k: [[r[k] for r in group] for group in a] for k in ("frgn", "inst", "ind")}
    for series in values.values():
        nums(*series[0], *series[1])
    return dict(days=days, **values)


def chip(src, k, old):
    se = src["semi"]
    pts = se["dram"] if k == "DDR5" else se["gpu"][k]
    a = [[fmt(d), p] for d, p, *_ in pts[-60:]]
    ordered([r[0] for r in a], min(15, len(old)))
    fresh(a[-1][0], old[-1][0])
    require(all(r[1] > 0 for r in a))
    return a


def exports(src, prev):
    rows = [r[:3] for r in src["exports"]["total"][-12:]]
    p = keep(src["exports"]["partial"], "pub", "ym", "days", "exp", "semi", "exp_yoy", "semi_yoy")
    fresh(p["pub"], prev["partial"]["pub"])
    fresh(rows[-1][0] + "01", prev["exports"][-1][0] + "01")
    ordered([r[0] + "01" for r in rows], 12)
    fmt(p["ym"] + "01")
    nums(p["exp_yoy"], p["semi_yoy"])
    require(p["exp"] > 0 and 0 <= p["semi"] <= p["exp"] and all(0 < r[2] <= r[1] for r in rows))
    return [rows, p]


def fed(src, old):
    f = src["fomc"]
    if fmt(f["asof"]) < fmt(old):
        return None
    day = f["asof"]
    rows = [keep(r, "end", "hike", "hike_wk", "rate", "rate_wk") for r in f["path"]["rows"]]
    ordered([r["end"] for r in rows])
    for r in rows:
        nums(r["rate"], r["rate_wk"])
        require(0 <= r["hike"] <= 100 and 0 <= r["hike_wk"] <= 100)
    return [day, rows]


def morning(src, prev):
    am = src["brief"]["items"]["morning"]
    day = fresh(am["d"], prev.get("morning", {}).get("day", am["d"]))
    b = keep(am["facts"]["breadth"], "up", "down", "n")
    require(b["up"] >= 0 and b["down"] >= 0 and 0 < b["up"] + b["down"] <= b["n"])
    prices = [am["facts"]["index"][k] for k in ("spy", "qqq", "iwm")]
    nums(*prices)
    return dict(day=day, prices=prices, **b)


def sector(src, prev):
    close = src["brief"]["items"]["close"]
    day = fresh(close["d"], prev.get("sectorDay", prev["dates"][1]))
    sectors = close["facts"]["sectors"]
    require(len(sectors) == 11)
    nums(*[r[1] for r in sectors])
    return [day, sorted(sectors, key=lambda r: -r[1])]


def etfs(src, old):
    etf = src["etf"]
    day = fresh(etf["holdings"]["as_of"], old)
    funds = []
    for k in ["1d", "1w", "1m"]:
        x = etf["flow"][k]
        values = [[r["t"], r["a"]] for j in ("buy", "sell") for r in x[j][:4]]
        require(len(values) == 8 and x["n_etf"] > 0 and fmt(day) > fmt(x["base"]))
        nums(*[r[1] for r in values])
        funds.append({"base": x["base"], "n": x["n_etf"], "values": values})
    return [day, funds]


def options(src, old):
    sp = src["options"]["idx"][0]
    fresh(sp["d"], old["d"])
    fmt(sp["ev"])
    nums(sp["s"])
    views = [keep(sp[k], "cw", "pw", "pin", "ne", "r") for k in ["near", "m30"]]
    for v in views:
        nums(v["cw"], v["pw"], v["ne"])
        require(len(v["r"]) >= 2)
        for r in v["r"]:
            nums(*r[:3])
    return dict(**keep(sp, "s", "ev", "d"), views=views)


def earnings(src, i, details, prev):
    values = []
    labels = []
    if i:
        report = src["season"]["season"]
        counts = [report["fig"], report["up"]]
        for ticker in ("MSFT", "GOOG", "AAPL", "META"):
            r = next(v for v in report["released"] if v["t"] == ticker)
            values.append([ticker, r["y"], r["q"]])
            end = fmt(r["end"])
            labels.append(end[:4] + "Q" + str((int(end[4:6]) + 2) // 3))
        require(len(set(labels)) == 1 and labels[0][5] + "분기" == src["season"]["quarter"])
        labels = labels[:1]
    else:
        report = src["earn_season"]
        counts = [report["sum"][k] for k in ("fig", "op_up")]
        for ticker in ("005930", "000660", "005380", "066570"):
            group = details[ticker]["qoq"]["op"][-2:]
            q = [v["label"] for v in group]
            require(len(q) == 2 and (not labels or labels == q))
            labels = q
            values.append([src["stocks"][ticker]["name"], *[v["growth"] for v in group]])
        end = fmt(report["q"])
        require(labels[-1] == end[:4] + "Q" + str((int(end[4:6]) + 2) // 3))
    require(all(re.fullmatch(r"\d{4}Q[1-4]", q) for q in labels))
    require(0 <= counts[1] <= counts[0] and counts[0] > 0)
    require(labels[-1] >= prev["quarters"][i])
    for row in values:
        nums(*row[1:])
    return [values, counts, labels]


def lab(board, old):
    ordered(board["days"])
    fresh(board["days"][-1], old["days"][-1])
    rows = []
    for prior in old["rows"]:
        # Only strategies for which the page has a matching explanatory text.
        r = next(x for x in board["rows"] if x["id"] == prior["id"] and not x["base"])
        line = [n for n in r["ret"] if n is not None]
        require(2 <= len(line) <= len(board["days"]) and line[-1] == r["ret_now"])
        nums(*line, r["ret_now"], r["ex_now"], r["day"])
        fmt(r["since"])
        y3 = keep(r["y3"], *[k for k in ("ex_ann", "mdd") if k in r["y3"]])
        for v in y3.values():
            if v is not None:
                nums(v)
        rows.append(
            {
                **keep(prior, "id", "name"),
                **keep(r, "since", "day", "ret_now", "ex_now"),
                "line": line,
                "y3": y3,
            }
        )
    dates = board["y3"]["span"]
    ordered(dates)
    return {"days": board["days"], "dates": dates, "rows": rows}


def paper(src, i, old):
    book = (src["paper"]["book"] if i else src["paper"])["strats"]
    keys = (
        ["fear", "ict", "emerging", "leader", "long", "div", "gb"]
        if i
        else ["fear", "month", "long", "div", "gb"]
    )
    rows = []
    for j, k in enumerate(keys):
        v = book.get(k, {}).get("variants", {}).get("base", {})
        if not v.get("curve"):
            rows.append(old[j])
            continue
        start, end = v["curve"][0][0], v["curve"][-1][0]
        require(fmt(start) <= fmt(end))
        if old[j]:
            fresh(end, old[j]["end"])
        stats = keep(v["stats"], "ret", "ex_ret", "mdd")
        nums(*stats.values())
        rows.append(dict(start=start, end=end, **stats))
    return rows


def refresh(data, history, i, src):
    tag = ["kr", "us"][i]
    main = update(tag + " indices", lambda: market(src, i, data))
    if not main:
        return False
    day, data["indices"][i], data["indexDays"][i] = main
    data["dates"][i] = day
    print(tag, "session", day, flush=True)

    def section(key, fn):
        new = update(tag + " " + key, fn)
        if new is not None:
            data[key] = new

    sig = update(tag + " market breadth", lambda: signals(src, i, history))
    if sig:
        history[2 * i : 2 * i + 2] = sig
    f = update(tag + " FOMC", lambda: fed(src, data["fed"]))
    if f:
        data["fed"], data["rates"] = f
    for k, v in data["chips"][i].items():
        new = update(tag + " " + k, lambda k=k, v=v: chip(src, k, v))
        if new:
            data["chips"][i][k] = new
    details = {}
    if i == 0:
        paths = {
            t: "d/" + day + "/" + t + ".json" for t in ("080220", "005930", "000660", "005380", "066570")
        }
        paths["board"] = "research_board.json"
        with ThreadPoolExecutor(4) as pool:
            jobs = {k: pool.submit(get, tag, path) for k, path in paths.items()}
            for k, job in jobs.items():
                try:
                    details[k] = job.result()
                except FEED_ERRORS as exc:
                    warn(tag + " " + k, exc)
        section("credit", lambda: credit(src, data["credit"]))
        section("flow", lambda: flows(src, data["flow"]))
        ex = update("kr exports", lambda: exports(src, data))
        if ex:
            data["exports"], data["partial"] = ex
    else:
        section("morning", lambda: morning(src, data))
        section("options", lambda: options(src, data["options"]))
        sectors = update("us sectors", lambda: sector(src, data))
        if sectors:
            data["sectorDay"], data["sectors"] = sectors
        funds = update("us ETF", lambda: etfs(src, data["etfDate"]))
        if funds:
            data["etfDate"], data["funds"] = funds
    for j, prev in enumerate(data["stocks"][i]):
        t = prev["code"]
        item = update(tag + " " + t, lambda t=t, prev=prev: stock(t, prev["name"], src, details.get(t), prev))
        if item:
            data["stocks"][i][j] = item
    report = update(tag + " earnings", lambda: earnings(src, i, details, data))
    if report:
        data["earnings"][i], data["earnCount"][i], q = report
        data["quarters"][i] = q[-1]
        data["earnDay"][i] = day
        if not i:
            data["comparison"] = q
    board = update(tag + " strategies", lambda: lab(src["lab"] if i else details["board"], data["lab"][i]))
    if board:
        data["lab"][i] = board
    results = update(tag + " simulation", lambda: paper(src, i, data["paper"][i]))
    if results:
        data["paper"][i] = results
    return True


def save(data, history):
    files = {DATA: encode("samples", data), CHARTS: encode("historyData", history)}
    version = "47-" + hashlib.sha256("".join(files.values()).encode()).hexdigest()[:12]
    for path in PAGES:
        html = path.read_text(encoding="utf-8")
        html, count = re.subn(
            r"(/house/(?:research-data|market-data)\.js\?v=)[\w-]+", lambda m: m[1] + version, html
        )
        require(count == 2)
        files[path] = html
    for path, value in files.items():
        if path.read_text(encoding="utf-8") != value:
            path.write_text(value, encoding="utf-8", newline="\n")
    print("Snapshot", version, "warnings", len(warnings))


def main():
    from copy import deepcopy

    data = read(DATA, "samples")
    history = read(CHARTS, "historyData")
    refreshed = 0
    with ThreadPoolExecutor(2) as pool:
        jobs = [pool.submit(get, market) for market in ("kr", "us")]
        for i, job in enumerate(jobs):
            try:
                new, charts = deepcopy(data), deepcopy(history)
                if refresh(new, charts, i, job.result()):
                    clean(new)
                    clean(charts)
                    data, history = new, charts
                    refreshed += 1
            except FEED_ERRORS as exc:
                warn(["kr", "us"][i], exc)
    require(refreshed > 0)
    save(data, history)


if __name__ == "__main__":
    main()
