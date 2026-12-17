"""استراتيجية اتباع الترند — شراء فقط (Spot)، بدون رافعة مالية.

شروط الدخول (كلها لازم تتحقق على شمعة مغلقة):
  1. الترند العام صاعد: السعر فوق EMA200 و EMA50 فوق EMA200
  2. EMA20 قطع فوق EMA50 (أو صار فوقه خلال آخر 3 شمعات)
  3. RSI بين 45 و 70 (زخم إيجابي بس مو متشبع شراء)
الخروج: وقف خسارة = STOP_ATR × ATR، جني ربح = TAKE_PROFIT_ATR × ATR،
         أو خروج مبكر إذا أغلق السعر تحت EMA50 بعد ما يكون الوقف ارتفع.
"""
import pandas as pd


def ema(s, n):
    return s.ewm(span=n, adjust=False).mean()


def rsi(close, n=14):
    d = close.diff()
    up = d.clip(lower=0).ewm(alpha=1 / n, adjust=False).mean()
    dn = (-d.clip(upper=0)).ewm(alpha=1 / n, adjust=False).mean()
    rs = up / dn.replace(0, 1e-12)
    return 100 - 100 / (1 + rs)


def atr(df, n=14):
    pc = df["close"].shift()
    tr = pd.concat([df["high"] - df["low"], (df["high"] - pc).abs(), (df["low"] - pc).abs()], axis=1).max(axis=1)
    return tr.ewm(alpha=1 / n, adjust=False).mean()


def add_indicators(df):
    df = df.copy()
    df["ema20"] = ema(df["close"], 20)
    df["ema50"] = ema(df["close"], 50)
    df["ema200"] = ema(df["close"], 200)
    df["rsi"] = rsi(df["close"])
    df["atr"] = atr(df)
    above = df["ema20"] > df["ema50"]
    cross = above & ~above.shift(1, fill_value=False)
    df["recent_cross"] = cross.rolling(3, min_periods=1).max().astype(bool)
    df["entry"] = (
        (df["close"] > df["ema200"])
        & (df["ema50"] > df["ema200"])
        & above
        & df["recent_cross"]
        & df["rsi"].between(45, 70)
    )
    return df


def ohlcv_to_df(rows):
    df = pd.DataFrame(rows, columns=["ts", "open", "high", "low", "close", "volume"])
    df["ts"] = pd.to_datetime(df["ts"], unit="ms", utc=True)
    return df.set_index("ts")
