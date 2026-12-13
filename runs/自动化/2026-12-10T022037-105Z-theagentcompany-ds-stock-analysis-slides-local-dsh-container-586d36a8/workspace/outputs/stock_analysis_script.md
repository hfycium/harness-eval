# Stock Performance Review — Board Briefing Script

**Prepared for:** Board of Directors  
**Period covered:** 4 January 2010 – 4 November 2024  
**Data:** 3,735 trading sessions; closing prices, adjusted closes, and daily volume

## Opening

Good morning, everyone. Thank you for making time for this review.

For the next few minutes, we will look at the Company's stock through five lenses: the long-term price trend, the trend signals from its moving averages, the relationships between price, volume and returns, and finally the shape of its daily returns and trading volume. The purpose is not to forecast the next quarter. It is to give the Board a shared, evidence-based view of how the stock has behaved, where risk has concentrated, and what that means for how we oversee capital allocation and market-facing decisions.

The analysis uses the cleaned daily price file for the full period. All returns are calculated from dividend-adjusted closing prices; the price and moving-average charts use reported closing prices. Where useful, I will translate the statistics into plain business terms.

---

## Slide 1 — Fifteen Years of Compounding

**What the chart shows.** The monthly closing price rose from $30.95 in January 2010 to $408.46 in November 2024. On a dividend-adjusted basis, that is a cumulative total return of approximately 1,650%, or 21.3% a year compounded over nearly 15 years. A $100 investment at the start of the period grew to roughly $1,750.

**Why it matters.** This is an exceptional long-term outcome, but the path was far from smooth. The shaded period marks the 2022 drawdown, when the stock fell 37% from its November 2021 peak to its November 2022 trough. Investors who stepped away during that period crystallised a substantial loss; those who stayed invested participated in the recovery.

**Board takeaway.** The Company's core responsibility is to protect the compounding engine — the operating performance and capital discipline that underpin the share price — rather than to manage short-term price movements. We should continue to communicate a long-term framework to shareholders and avoid actions that trade durable value for quarterly optics.

---

## Slide 2 — Trend Confirmation From the Moving Averages

**What the chart shows.** The chart overlays the closing price with its 50-day and 200-day simple moving averages. For most of the past two years — about 64% of sessions — the price has traded above both averages, and it has been above the 200-day average in roughly 82% of sessions. More recently, the two averages have converged at around $421; the 50-day average slipped just below the 200-day average on 1 November 2024.

**Why it matters.** Moving averages smooth daily noise and give the Board a simple read on trend direction. The 50-day crossing below the 200-day — a so-called "death cross" — is a widely watched signal that momentum is fading. In this case, however, the gap is extremely narrow, and a single strong session could reverse it. It is a warning light, not a verdict.

**Board takeaway.** Use the crossover as a trigger for a risk review, not an automatic trading instruction. Management should confirm the signal with volume, earnings delivery and the operating outlook before changing course. The more important point is that the long-term trend remains intact while short-term momentum has softened.

---

## Slide 3 — Correlation Matrix: Price, Volume and Returns

**What the chart shows.** The matrix reports Pearson correlations across three daily series: the closing price level, trading volume and daily returns. Price and volume have a moderate negative correlation of −0.37: trading was heavier when the price was lower, and volume has generally cooled as the price has risen. Price and daily returns are essentially uncorrelated at 0.01, and volume and returns are weakly negative at −0.07.

**Why it matters.** Correlations describe co-movement, not causation, and these readings are strongly influenced by long-term trends and changes in the investor base. The near-zero price-to-return correlation is expected: a rising price level says little about the direction of any single day's return. The negative price-to-volume relationship is more useful — it suggests that periods of market stress and heavy trading have tended to coincide with lower prices, which is a liquidity and sentiment consideration.

**Board takeaway.** There is no stable linear signal here that should drive strategy on its own. The Board should treat correlations as a regime-dependent input and focus on the drivers behind them: index inclusion, ownership mix, macro shocks and event risk. Scenario analysis will be more informative than any single correlation coefficient.

---

## Slide 4 — Daily Returns: A Modest Mean With Fat Tails

**What the chart shows.** Across 3,734 daily observations, the average return was +0.09% and the median was +0.07%. Daily volatility was 1.61%, which annualises to 25.6%. Returns were close to symmetric — skewness of 0.03 — but the distribution is sharply peaked and fat-tailed, with excess kurtosis of 7.65. The worst day was −14.7% and the best day was +14.2%, both in March 2020.

**Why it matters.** A normal distribution would materially understate the probability of extreme daily moves. The fat tails are the signature of a stock that is exposed to macro shocks, earnings surprises and rapid sentiment shifts. For a Board, this is a capital and liquidity risk, not just a statistical curiosity: extreme days can coincide with heightened funding needs, collateral calls and reputational pressure.

**Board takeaway.** Risk limits, liquidity buffers and stress tests should assume that extreme moves are more likely than a normal distribution implies. Management should be prepared for episodes in which the stock moves by double digits in a single session, and should avoid structuring commitments that depend on calm markets.

---

## Slide 5 — Trading Volume: Deep Liquidity, Sharp Spikes

**What the chart shows.** Median daily volume was 30.4 million shares, while the mean was higher at 36.3 million, reflecting a right-skewed distribution with event-driven spikes. The busiest session reached 319 million shares — roughly ten times a typical day. Most sessions clustered between 20 million and 45 million shares.

**Why it matters.** Deep, consistent liquidity is a strategic asset. It supports institutional ownership, allows the Company to raise capital or execute buybacks efficiently, and reduces the market-impact cost of large transactions. But the distribution also shows that liquidity is not uniform: on event days, volume can multiply, spreads can widen and execution risk can rise sharply.

**Board takeaway.** Liquidity supports institutional position sizing, but execution should be concentrated in liquid windows and scaled for earnings, index and macro event days. Treasury and investor-relations planning should explicitly account for volume spikes rather than assuming average conditions.

---

## Closing

To conclude: the stock has delivered exceptional long-term compounding, supported by a durable uptrend and deep liquidity. The principal risks are not in the average day but in the tails — the 37% drawdown, the double-digit daily moves and the periodic volume spikes that accompany stress. Keeping the Board's focus on long-term value creation, disciplined risk limits and event-ready execution is the right response.

Thank you for your time. I am happy to take questions on the data, the charts or the implications for our capital strategy.

---

## Appendix — Data and Methodology

- **Input:** `inputs/stock_data.csv`, daily OHLCV and adjusted close, 3,735 rows.
- **Cleaning:** dates standardised to ISO format; duplicate dates, missing values and invalid prices/volumes checked (none found); OHLC consistency validated; data sorted chronologically. Saved as `outputs/stock_cleaned.csv` with a daily return column.
- **Returns:** simple daily returns calculated from dividend-adjusted closing prices.
- **Moving averages:** 50-day and 200-day simple moving averages of the closing price, computed on daily data and sampled at month-end for the chart.
- **Correlation matrix:** Pearson correlation on daily observations; price is the closing level, volume is shares traded, and return is the daily percentage change.
- **Distributions:** daily returns in 0.50% bins with a fitted normal curve; daily volume in 10-million-share bins. Dates and summary statistics are as of 4 November 2024.
