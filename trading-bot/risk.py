"""إدارة المخاطر — هنا قلب "الريسك المنخفض"."""
from datetime import datetime, timezone


def position_size(equity, entry, stop, cfg):
    """كمية الشراء بحيث لو ضرب الوقف تخسر RISK_PER_TRADE من الرصيد فقط."""
    risk_per_unit = entry - stop
    if risk_per_unit <= 0:
        return 0.0
    qty_by_risk = (equity * cfg.risk_per_trade) / risk_per_unit
    qty_by_cap = (equity * cfg.max_position_pct) / entry
    return max(0.0, min(qty_by_risk, qty_by_cap))


class Guard:
    """يوقف التداول عند تجاوز حد الخسارة اليومي أو أقصى تراجع."""

    def __init__(self, cfg, state):
        self.cfg = cfg
        self.s = state
        self.s.setdefault("peak_equity", None)
        self.s.setdefault("day", None)
        self.s.setdefault("day_start_equity", None)
        self.s.setdefault("halted", False)

    def update(self, equity, now=None):
        now = now or datetime.now(timezone.utc)
        day = now.strftime("%Y-%m-%d")
        if self.s["day"] != day:
            self.s["day"] = day
            self.s["day_start_equity"] = equity
        if self.s["peak_equity"] is None or equity > self.s["peak_equity"]:
            self.s["peak_equity"] = equity
        dd = 1 - equity / self.s["peak_equity"]
        if dd >= self.cfg.max_drawdown:
            self.s["halted"] = True

    def can_open(self, equity):
        if self.s["halted"]:
            return False, "متوقف نهائياً: تجاوز أقصى تراجع (MAX_DRAWDOWN) — راجع الوضع وأعد التشغيل يدوياً"
        start = self.s["day_start_equity"] or equity
        if 1 - equity / start >= self.cfg.max_daily_loss:
            return False, "متوقف لبقية اليوم: تجاوز حد الخسارة اليومي"
        return True, ""
