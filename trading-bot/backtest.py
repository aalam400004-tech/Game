"""اختبار الاستراتيجية على بيانات تاريخية قبل أي تداول حقيقي.

  python backtest.py                       # BTC/USDT آخر سنتين
  python backtest.py --symbol ETH/USDT --days 1000
  python backtest.py --synthetic           # بيانات عشوائية (بدون إنترنت، للتجربة فقط)
"""
import argparse

import numpy as np
import pandas as pd

from config import Config
from risk import position_size
from strategy import add_indicators, ohlcv_to_df


def fetch(cfg, symbol, days):
    import ccxt
    ex = getattr(ccxt, cfg.exchange)({"enableRateLimit": True})
    tf_ms = ex.parse_timeframe(cfg.timeframe) * 1000
    since = ex.milliseconds() - days * 86_400_000
    rows = []
    while since < ex.milliseconds() - tf_ms:
        batch = ex.fetch_ohlcv(symbol, cfg.timeframe, since=since, limit=1000)
        if not batch:
            break
        rows += batch
        since = batch[-1][0] + tf_ms
    return ohlcv_to_df(rows).loc[lambda d: ~d.index.duplicated()]


def synthetic(n=4000, seed=1):
    rng = np.random.default_rng(seed)
    ret = rng.normal(0.0002, 0.015, n) + 0.002 * np.sin(np.arange(n) / 150)
    close = 30000 * np.exp(np.cumsum(ret))
    op = np.r_[close[0], close[:-1]]
    hi = np.maximum(op, close) * (1 + np.abs(rng.normal(0, 0.005, n)))
    lo = np.minimum(op, close) * (1 - np.abs(rng.normal(0, 0.005, n)))
    idx = pd.date_range("2023-01-01", periods=n, freq="4h", tz="UTC")
    return pd.DataFrame({"open": op, "high": hi, "low": lo, "close": close, "volume": 1.0}, index=idx)


def backtest(df, cfg, start=1000.0):
    df = add_indicators(df).iloc[200:]
    cash, pos, trades, curve = start, None, [], []
    peak, halted = start, False
    day, day_start = None, start
    for i in range(len(df) - 1):
        bar, nxt = df.iloc[i], df.iloc[i + 1]
        eq = cash + (pos["qty"] * bar["close"] if pos else 0)
        curve.append(eq)
        peak = max(peak, eq)
        if 1 - eq / peak >= cfg.max_drawdown:
            halted = True
        d = df.index[i].date()
        if d != day:
            day, day_start = d, eq

        if pos:
            exit_px = reason = None
            if nxt["low"] <= pos["stop"]:  # نفترض الأسوأ: الوقف قبل الهدف
                exit_px, reason = min(pos["stop"], nxt["open"]), "stop"
            elif nxt["high"] >= pos["tp"]:
                exit_px, reason = max(pos["tp"], nxt["open"]), "tp"
            if exit_px:
                cash += pos["qty"] * exit_px * (1 - cfg.fee)
                trades.append((exit_px - pos["entry"]) * pos["qty"] - pos["qty"] * pos["entry"] * cfg.fee * 2)
                pos = None
            elif nxt["close"] - pos["entry"] >= pos["entry"] - pos["init"]:
                pos["stop"] = max(pos["stop"], pos["entry"])
        elif bar["entry"] and not halted and 1 - eq / day_start < cfg.max_daily_loss:
            entry = nxt["open"]
            stop = entry - cfg.stop_atr * bar["atr"]
            qty, _ = position_size(eq, entry, stop, cfg)
            qty = min(qty, cash / (entry * (1 + cfg.fee)))
            if qty > 0 and qty * entry >= cfg.min_order_usd:
                cash -= qty * entry * (1 + cfg.fee)
                pos = {"qty": qty, "entry": entry, "stop": stop, "init": stop,
                       "tp": entry + cfg.take_profit_atr * bar["atr"]}
    final = cash + (pos["qty"] * df["close"].iloc[-1] if pos else 0)
    curve = pd.Series(curve + [final])
    max_dd = (1 - curve / curve.cummax()).max()
    wins = [t for t in trades if t > 0]
    bh = df["close"].iloc[-1] / df["close"].iloc[0] - 1
    print(f"الفترة: {df.index[0].date()} → {df.index[-1].date()}  ({len(df)} شمعة)")
    print(f"الرصيد: {start:.2f} → {final:.2f}   العائد: {final / start - 1:+.1%}")
    print(f"أقصى تراجع (Max Drawdown): {max_dd:.1%}")
    print(f"عدد الصفقات: {len(trades)}   نسبة الربح: {len(wins) / max(1, len(trades)):.0%}")
    if trades:
        gl = -sum(t for t in trades if t < 0)
        print(f"Profit factor: {sum(wins) / gl:.2f}" if gl else "Profit factor: ∞")
    print(f"للمقارنة — شراء واحتفاظ: {bh:+.1%}")
    if halted:
        print("⚠️ وصل حد أقصى التراجع وتوقف عن فتح صفقات جديدة")
    return final, max_dd, trades


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--symbol", default="BTC/USDT")
    ap.add_argument("--days", type=int, default=730)
    ap.add_argument("--synthetic", action="store_true")
    a = ap.parse_args()
    cfg = Config()
    data = synthetic() if a.synthetic else fetch(cfg, a.symbol, a.days)
    backtest(data, cfg, cfg.paper_start_balance)
