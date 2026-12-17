import os
from dataclasses import dataclass

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
except ImportError:
    pass


def _f(name, default):
    return float(os.getenv(name, default))


@dataclass
class Config:
    exchange: str = os.getenv("EXCHANGE", "binance")
    symbols: tuple = tuple(s.strip() for s in os.getenv("SYMBOLS", "BTC/USDT,ETH/USDT").split(",") if s.strip())
    timeframe: str = os.getenv("TIMEFRAME", "4h")
    mode: str = os.getenv("MODE", "paper").lower()
    paper_start_balance: float = _f("PAPER_START_BALANCE", 1000)
    api_key: str = os.getenv("API_KEY", "")
    api_secret: str = os.getenv("API_SECRET", "")
    risk_per_trade: float = _f("RISK_PER_TRADE", 0.01)
    max_position_pct: float = _f("MAX_POSITION_PCT", 0.25)
    max_open_positions: int = int(os.getenv("MAX_OPEN_POSITIONS", 2))
    max_daily_loss: float = _f("MAX_DAILY_LOSS", 0.03)
    max_drawdown: float = _f("MAX_DRAWDOWN", 0.10)
    stop_atr: float = _f("STOP_ATR", 2.0)
    take_profit_atr: float = _f("TAKE_PROFIT_ATR", 4.0)
    fee: float = _f("FEE", 0.001)  # 0.1% لكل عملية
    min_order_usd: float = _f("MIN_ORDER_USD", 5.0)  # أقل صفقة تقبلها المنصة
    max_risk_at_min_order: float = _f("MAX_RISK_AT_MIN_ORDER", 0.025)
    max_position_at_min_order: float = _f("MAX_POSITION_AT_MIN_ORDER", 0.6)

    def validate(self):
        assert self.mode in ("paper", "live"), "MODE لازم يكون paper أو live"
        assert 0 < self.risk_per_trade <= 0.02, "RISK_PER_TRADE لازم يكون بين 0 و 2% (ريسك منخفض)"
        assert 0 < self.max_risk_at_min_order <= 0.03, "MAX_RISK_AT_MIN_ORDER لازم يكون 3% أو أقل"
        assert 0 < self.max_position_pct <= 0.5, "MAX_POSITION_PCT لازم يكون 50% أو أقل"
        if self.mode == "live":
            assert self.api_key and self.api_secret, "الوضع live يحتاج API_KEY و API_SECRET"
