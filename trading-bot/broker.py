"""طبقة التنفيذ: وهمي (paper) أو حقيقي (live) عبر ccxt."""
import logging
import ccxt

log = logging.getLogger("bot")


def make_exchange(cfg):
    klass = getattr(ccxt, cfg.exchange)
    params = {"enableRateLimit": True, "options": {"defaultType": "spot"}}
    if cfg.mode == "live":
        params.update(apiKey=cfg.api_key, secret=cfg.api_secret)
    ex = klass(params)
    ex.load_markets()
    return ex


class PaperBroker:
    def __init__(self, ex, cfg, state):
        self.ex, self.cfg, self.s = ex, cfg, state
        self.s.setdefault("cash", cfg.paper_start_balance)

    def price(self, symbol):
        return float(self.ex.fetch_ticker(symbol)["last"])

    def min_cost(self, symbol):
        return self.cfg.min_order_usd

    def equity(self, positions):
        return self.s["cash"] + sum(p["qty"] * self.price(sym) for sym, p in positions.items())

    def buy(self, symbol, qty, stop):
        px = self.price(symbol)
        cost = qty * px * (1 + self.cfg.fee)
        if cost > self.s["cash"]:
            qty = self.s["cash"] / (px * (1 + self.cfg.fee))
            cost = self.s["cash"]
        self.s["cash"] -= cost
        return qty, px, None

    def sell(self, symbol, pos):
        px = self.price(symbol)
        self.s["cash"] += pos["qty"] * px * (1 - self.cfg.fee)
        return px

    def stop_filled(self, symbol, pos):
        return None


class LiveBroker:
    def __init__(self, ex, cfg, state):
        self.ex, self.cfg, self.s = ex, cfg, state
        self.quote = cfg.symbols[0].split("/")[1]

    def price(self, symbol):
        return float(self.ex.fetch_ticker(symbol)["last"])

    def equity(self, positions):
        bal = self.ex.fetch_balance()
        total = float(bal["total"].get(self.quote, 0) or 0)
        for sym, p in positions.items():
            total += p["qty"] * self.price(sym)
        return total

    def min_cost(self, symbol):
        lim = self.ex.market(symbol).get("limits", {}) or {}
        mc = (lim.get("cost") or {}).get("min") or 0
        ma = (lim.get("amount") or {}).get("min") or 0
        return max(float(mc), float(ma) * self.price(symbol))

    def free_cash(self):
        return float(self.ex.fetch_balance()["free"].get(self.quote, 0) or 0)

    def buy(self, symbol, qty, stop):
        px = self.price(symbol)
        qty = min(qty, self.free_cash() * 0.995 / px)
        qty = float(self.ex.amount_to_precision(symbol, qty))
        m = self.ex.market(symbol)
        min_amt = (m.get("limits", {}).get("amount", {}) or {}).get("min") or 0
        min_cost = (m.get("limits", {}).get("cost", {}) or {}).get("min") or 0
        if qty <= 0 or qty < min_amt or qty * px < min_cost:
            raise ValueError(f"الكمية {qty} أقل من الحد الأدنى للمنصة")
        order = self.ex.create_order(symbol, "market", "buy", qty)
        filled = float(order.get("filled") or qty)
        avg = float(order.get("average") or px)
        # المنصة تخصم العمولة من العملة المشتراة أحياناً — نبيع اللي فعلاً عندنا
        base = symbol.split("/")[0]
        held = float(self.ex.fetch_balance()["free"].get(base, filled) or filled)
        filled = float(self.ex.amount_to_precision(symbol, min(filled, held)))
        stop_id = None
        try:  # وقف خسارة حقيقي عند المنصة يحميك حتى لو البوت طفى
            sp = float(self.ex.price_to_precision(symbol, stop))
            lp = float(self.ex.price_to_precision(symbol, stop * 0.995))
            o = self.ex.create_order(symbol, "limit", "sell", filled, lp, {"stopPrice": sp})
            stop_id = o["id"]
            log.info("وقف خسارة عند المنصة: %s @ %s", symbol, sp)
        except Exception as e:  # noqa: BLE001
            log.warning("ما قدرت أحط وقف عند المنصة (%s) — البوت بيراقب الوقف بنفسه، خله شغال", e)
        return filled, avg, stop_id

    def sell(self, symbol, pos):
        if pos.get("stop_id"):
            try:
                self.ex.cancel_order(pos["stop_id"], symbol)
            except Exception as e:  # noqa: BLE001
                log.warning("إلغاء أمر الوقف فشل: %s", e)
        qty = float(self.ex.amount_to_precision(symbol, pos["qty"]))
        order = self.ex.create_order(symbol, "market", "sell", qty)
        return float(order.get("average") or self.price(symbol))

    def stop_filled(self, symbol, pos):
        """لو أمر الوقف عند المنصة تنفذ، يرجع سعر التنفيذ."""
        if not pos.get("stop_id"):
            return None
        try:
            o = self.ex.fetch_order(pos["stop_id"], symbol)
            if o["status"] == "closed":
                return float(o.get("average") or o.get("price"))
        except Exception as e:  # noqa: BLE001
            log.warning("فحص أمر الوقف فشل: %s", e)
        return None
