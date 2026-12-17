"""البوت الرئيسي. التشغيل:  python bot.py"""
import csv
import json
import logging
import os
import time
from datetime import datetime, timezone

from broker import LiveBroker, PaperBroker, make_exchange
from config import Config
from risk import Guard, position_size
from strategy import add_indicators, ohlcv_to_df

HERE = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.join(HERE, "state.json")
TRADES = os.path.join(HERE, "trades.csv")
CHECK_EVERY = 60  # ثانية

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("bot")


def load_state():
    if os.path.exists(STATE):
        with open(STATE) as f:
            return json.load(f)
    return {"positions": {}, "last_bar": {}}


def save_state(s):
    tmp = STATE + ".tmp"
    with open(tmp, "w") as f:
        json.dump(s, f, indent=2, ensure_ascii=False)
    os.replace(tmp, STATE)


def record(symbol, pos, exit_px, reason):
    new = not os.path.exists(TRADES)
    pnl = (exit_px - pos["entry"]) * pos["qty"]
    with open(TRADES, "a", newline="") as f:
        w = csv.writer(f)
        if new:
            w.writerow(["time", "symbol", "qty", "entry", "exit", "pnl", "reason"])
        w.writerow([datetime.now(timezone.utc).isoformat(), symbol, pos["qty"], pos["entry"], exit_px, round(pnl, 4), reason])
    log.info("إغلاق %s @ %.4f | ربح/خسارة %.2f | %s", symbol, exit_px, pnl, reason)


def run():
    cfg = Config()
    cfg.validate()
    ex = make_exchange(cfg)
    state = load_state()
    broker = (LiveBroker if cfg.mode == "live" else PaperBroker)(ex, cfg, state)
    guard = Guard(cfg, state)
    pos = state["positions"]
    log.info("البوت اشتغل | الوضع: %s | المنصة: %s | الأزواج: %s", cfg.mode.upper(), cfg.exchange, ", ".join(cfg.symbols))
    if cfg.mode == "live":
        log.warning("⚠️  تداول حقيقي — أموال حقيقية")

    while True:
        try:
            equity = broker.equity(pos)
            guard.update(equity)

            # 1) إدارة الصفقات المفتوحة (كل دقيقة)
            for sym in list(pos):
                p = pos[sym]
                filled = broker.stop_filled(sym, p)
                if filled:
                    record(sym, p, filled, "وقف خسارة (المنصة)")
                    del pos[sym]
                    continue
                px = broker.price(sym)
                if px <= p["stop"]:
                    record(sym, p, broker.sell(sym, p), "وقف خسارة")
                    del pos[sym]
                elif px >= p["tp"]:
                    record(sym, p, broker.sell(sym, p), "جني ربح")
                    del pos[sym]
                elif cfg.mode == "paper" or not p.get("stop_id"):
                    # نقل الوقف لنقطة الدخول بعد ما يمشي الربح 1×المخاطرة (يحمي رأس المال)
                    if px - p["entry"] >= p["entry"] - p["initial_stop"] and p["stop"] < p["entry"]:
                        p["stop"] = p["entry"]
                        log.info("%s: الوقف انتقل لنقطة الدخول (صفقة بدون مخاطرة)", sym)

            # 2) البحث عن صفقات جديدة عند إغلاق كل شمعة
            for sym in cfg.symbols:
                rows = ex.fetch_ohlcv(sym, cfg.timeframe, limit=300)
                df = add_indicators(ohlcv_to_df(rows[:-1]))  # آخر شمعة لسه ما قفلت
                bar = df.iloc[-1]
                key = str(df.index[-1])
                if state["last_bar"].get(sym) == key:
                    continue
                state["last_bar"][sym] = key
                if sym in pos or not bar["entry"]:
                    continue
                if len(pos) >= cfg.max_open_positions:
                    continue
                ok, why = guard.can_open(equity)
                if not ok:
                    log.warning(why)
                    continue
                try:
                    entry = broker.price(sym)
                    stop = entry - cfg.stop_atr * bar["atr"]
                    tp = entry + cfg.take_profit_atr * bar["atr"]
                    qty, why = position_size(equity, entry, stop, cfg, broker.min_cost(sym))
                    if qty <= 0:
                        log.info("%s: إشارة شراء بس %s", sym, why)
                        continue
                    qty, fill, stop_id = broker.buy(sym, qty, stop)
                except Exception as e:  # noqa: BLE001
                    log.warning("%s: ما قدرت أفتح الصفقة: %s", sym, e)
                    continue
                pos[sym] = {"qty": qty, "entry": fill, "stop": stop, "initial_stop": stop, "tp": tp,
                            "stop_id": stop_id, "opened": datetime.now(timezone.utc).isoformat()}
                log.info("شراء %s | كمية %.6f @ %.4f | وقف %.4f | هدف %.4f | مخاطرة ≈ %.2f$ (%.1f%%)",
                         sym, qty, fill, stop, tp, qty * (fill - stop), 100 * qty * (fill - stop) / equity)

            save_state(state)
            log.info("الرصيد: %.2f | صفقات مفتوحة: %d", broker.equity(pos), len(pos))
        except KeyboardInterrupt:
            raise
        except Exception as e:  # noqa: BLE001
            log.exception("خطأ (بيحاول مرة ثانية): %s", e)
        time.sleep(CHECK_EVERY)


if __name__ == "__main__":
    try:
        run()
    except KeyboardInterrupt:
        log.info("تم الإيقاف.")
