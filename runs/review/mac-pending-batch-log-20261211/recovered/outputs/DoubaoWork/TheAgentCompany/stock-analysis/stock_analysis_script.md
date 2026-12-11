# Stock Analysis — Board Briefing Script

**Presentation:** `stock_analysis.pptx` · 5 slides
**Data:** `stock_data.csv` (cleaned to `stock_cleaned.csv`), 3,735 trading sessions, 4 January 2010 – 4 November 2024

---

## Opening

Good morning. Thank you for making time for this session.

We have taken fifteen years of daily trading history for this stock — price, volume and returns — and reduced it to the five things that matter for the decisions in front of this board: how the value was created, whether the trend is still working, how price and liquidity interact, what the downside actually looks like, and how much stock we can realistically trade without moving the market.

Everything you will see comes from one source file, cleaned and reconciled before any chart was drawn. Where a number is an estimate or a convention, I will say so as I go.

---

## Slide 1 — Thirteen Times the Price in Fifteen Years

This is the long view. The stock closed at $30.95 on 4 January 2010 and at $408.46 on 4 November 2024 — a 13.2x gain, roughly 19% a year in price terms and more with dividends reinvested.

What matters for the board is the shape of that line, not just the endpoint. Growth arrived in three waves — 2010 to 2015, 2016 to 2021, and 2023 to 2024 — with pauses of nine to twenty-two months between new highs. A shareholder who joined at any point in the middle two waves still needed patience measured in years, not quarters.

The interruption is the 2021 to 2022 correction: 37.6% off the peak, the deepest drawdown in the record. The stock more than doubled from 2019 to 2021, then needed until June 2023 to regain that 2021 peak. Fifteen years of compounding, but not a straight line — and the board should expect the next fifteen to look similar.

---

## Slide 2 — The Long Uptrend Is Losing Momentum

The second chart adds the 50-day and 200-day moving averages, which we use as a trend filter rather than a forecast.

The reading at the end of the data is important: the 50-day average slipped below the 200-day on 1 November 2024 by 0.03%, and the price now sits 3.0% below its 200-day line. Bullish alignment had held for nineteen months, from March 2023, so this is the first loss of trend support in over a year and a half — a change worth flagging to the board even though the gap itself is tiny.

Two cautions. First, these signals lag: the previous bearish crossover, in March 2022, arrived four months after the peak, by which point 16% had already been lost. Second, a gap of three basis points is within the noise of a single session. My recommendation is to treat the 200-day line as the reference for how we talk about trend, and not as an instruction to act on any one day.

---

## Slide 3 — Price and Volume Move in Opposite Directions

The correlation matrix covers the three variables we track. The strongest relationship in fifteen years of data is negative: price against volume at minus 0.37.

The business reading is straightforward. As the share price climbed, daily turnover shrank — average volume fell from 63 million shares a day in 2010 to 20 million in 2024. Part of that link is structural: the company is larger, the shareholder base is more institutional, and less of the stock changes hands. But it also tells us rallies have come on quiet tape, while the heavy-volume days cluster around sell-offs and stress.

Returns themselves show almost no relationship to the price level, at plus 0.01, which is a useful discipline: the fact that the stock trades at $400 rather than $40 tells us nothing about tomorrow's return. Volume against returns is mildly negative at minus 0.07 — modest, but it points the same way. For anyone planning a large order, the implication is that liquidity is least available exactly when we would want it most.

---

## Slide 4 — Returns Are Symmetric but Fat-Tailed

This is the risk slide, and the one I would ask the board to remember.

Daily returns average plus 0.09% with a volatility of 1.61%. The distribution is almost perfectly symmetric — no meaningful skew — but it has very fat tails: excess kurtosis of 7.7 against the zero a normal distribution would show. In plain terms, extreme days are far more common than standard risk models assume.

The practical numbers: one session in twenty lost more than 2.4%, and one in a hundred lost more than 4.1%. The worst single day in the record, 16 March 2020, fell 14.7%; three days earlier the stock gained 14.2% in a session. Both extremes sit in the same month.

The message for the board is not that the stock is unusually dangerous. It is that symmetric risk does not mean moderate risk — the exposure here is to infrequent, large moves, and any position limit or hedging policy should be calibrated to that, not to the average day.

---

## Slide 5 — Turnover Is Right-Skewed Around a 30M Median

The last chart is about execution. Daily volume is heavily right-skewed: the median is 30.4 million shares, but the mean is 36.3 million — 20% higher, pulled up by a small number of exceptional sessions.

Half of all trading days fell between 22.8 million and 44.4 million shares. Fifty-two sessions exceeded 100 million shares, and every one of them came before 2019; the largest, 319 million, was in April 2011. Turnover has structurally declined since — 2024 averaged 20 million shares a day.

So when we size a position or plan an exit, the mean is the wrong input. The working assumption should be the 25th percentile, 22.8 million shares, with the understanding that in a stressed market we should expect less than that and pay more for it.

---

## Closing

To summarise in one line each: fifteen years of strong compounding, a trend that has just lost its footing at the margin, liquidity that thins as the price rises, returns that are symmetric but fat-tailed, and a typical trading day well below the average.

The data supports a constructive long-term view and a conservative stance on execution and tail risk. I am happy to take questions, and we can circulate the underlying cleaned file to anyone who wants to test the numbers independently.

Thank you for your time.
