Financial authorities sometimes describe volatility as the price of admission for long-term returns
Market data tells a story in layers: direction first, risk second, and participation third
Price action is the headline; moving averages and volume help explain what is happening beneath it
Behind every price chart is a distribution of daily outcomes and the liquidity that supports them
The data is clear enough to support a disciplined conversation about trend, risk, and execution
Our analysis is organized around five questions: where the price has been, how the trend is behaving,
how its signals relate, how returns are distributed, and how trading activity supports the market
When reading these charts, we separate long-term evidence from short-term noise, and emphasize
decisions the board can act on rather than market commentary for its own sake
Trend persistence is a useful reference, but it is not a forecast; volatility and liquidity both
matter when setting expectations for capital allocation, risk limits, and stakeholder communication

# Board Briefing: Stock Price and Risk Review
**Prepared for:** Board of Directors  
**Data window:** January 4, 2010 to November 4, 2024  
**Source:** `stock_data.csv` (cleaned and transformed for analysis)

## Opening remarks

Thank you for the time today. This briefing reviews fifteen years of daily market data for the stock,
with the goal of giving the board a shared, evidence-based view of performance, risk, and market
participation. The analysis is descriptive, not predictive: it summarizes what the data shows and
identifies where those patterns may matter for oversight and decision-making.

The presentation covers five views, each on its own slide: the long-run closing-price path, the
50- and 200-day moving averages, the relationships among price, volume, and returns, the daily-return
distribution, and the distribution of trading volume. The cleaned dataset and supporting calculations
are available alongside this script so that the figures can be traced and reproduced.

The headline is one of substantial long-term appreciation with meaningful episodic risk. That
combination is important: a strong compound return can coexist with drawdowns that test patience and
capital discipline. The charts that follow are arranged to move from that headline to the evidence
behind it.

## Slide 1 ? Closing prices over time

This chart answers the board's first question: how has the stock performed over the full period?
The closing price rose from $30.95 on January 4, 2010 to $408.46 on November 4, 2024. That is a
cumulative gain of roughly 1,220%, or about 19.0% annualized over 14.8 years. The path was not a
straight line: the stock consolidated through the early 2010s, accelerated after 2013, and experienced
a pronounced peak-to-trough decline in 2022 before recovering.

The move from a peak close of $343.11 on November 19, 2021 to a low of $214.25 on November 3, 2022
was a 37.6% drawdown. Recovery to the prior peak took until June 15, 2023. A later high of $467.56 on
July 5, 2024 was followed by a 12.6% pullback to the November 4 close. For the board, the key point is
that the long-run wealth creation is real, but it has required tolerance for extended periods of
underperformance and volatility.

The appropriate board takeaway is not that the stock always rises, but that the long-run slope has
been strong enough to reward a patient horizon. At the same time, the 2022 episode shows that peak
prices can be followed by sharp repricing. Capital planning and stakeholder communications should
acknowledge both facts.

## Slide 2 ? Closing prices with 50-day and 200-day moving averages

This chart adds two simple trend measures. The 50-day average responds more quickly to recent prices;
the 200-day average is slower and often serves as a long-term trend reference. When the 50-day average
is above the 200-day average, the recent trend is stronger than the long-term baseline; when it falls
below, short-term momentum has weakened relative to the longer record.

Across the period, the two averages crossed 17 times. That includes the major regime shifts around the
2022 decline and the 2023 recovery. At the final observation, the 50-day average was $420.52 and the
200-day average was $420.88 ? essentially converged (a gap of less than 0.1%). The latest close of
$408.46 was below both averages. This is a caution flag on near-term momentum, not evidence of a
broken long-term trend: the averages themselves are still high relative to their history, and the
200-day average has continued to rise.

For the board, moving averages are best treated as a discipline for reading trend changes, not as a
trading instruction. The convergence of the two averages tells us that the market is at an inflection
point and that recent price action has lost some upward momentum. It argues for watching the next few
months closely and avoiding extrapolation from the strong 2023?24 recovery alone.

## Slide 3 ? Correlation matrix: price, volume, and returns

The correlation matrix summarizes how three variables move together. The correlation between closing
price and volume is -0.37, indicating a moderate tendency for higher-price periods to coincide with
lower trading volume over this sample. That is consistent with the visible pattern of heavy volume in
the earlier, lower-priced years and lighter volume in later years. It is a sample-specific relationship,
not a causal law, and it should not be used to infer that price moves are driven by volume.

The correlation between daily returns and volume is -0.07, close to zero. In practical terms, knowing
whether a day's volume was high or low tells us very little about whether that day's return was
positive or negative. The correlation between closing price and daily returns is 0.02, also essentially
zero; this is expected because returns are changes in price rather than the price level itself.

The board takeaway is that volume is not a reliable short-term directional signal in this dataset.
Liquidity and participation matter for execution and market resilience, but they should be assessed
alongside other information. A low correlation does not mean volume is unimportant; it means volume
alone does not explain return direction.

## Slide 4 ? Daily return distribution

This chart shows the frequency of daily returns. The average daily return was 0.08%, with a standard
deviation of 1.62% and annualized volatility of 25.7%. About 52% of sessions were positive and 47% were
negative. The distribution is sharply peaked around zero but has fat tails: the best day gained 14.2%
and the worst day lost 14.7%. Both extremes occurred in March 2020, a reminder that market stress can
produce moves far outside the normal range.

The middle of the distribution is narrow. Half of all daily moves were within about 0.8% of zero, 84%
were within 2%, and 94% were within 3%. Those figures can help the board calibrate what "normal" looks
like and distinguish routine noise from a genuine risk event. The 1% and 99% quantiles were -4.1% and
+4.3% respectively; moves beyond that range were uncommon but not nonexistent.

The practical implication is that risk limits and communication plans should be built for tail events,
not just the average day. A 25.7% annualized volatility is substantial for a large-cap profile, and the
fat tails mean that a single session can materially change short-term perceptions. The board should
ensure that liquidity, disclosure, and contingency plans are sized for these episodes.

## Slide 5 ? Trading volume distribution

This chart shows how often trading volume fell into different ranges. The median session traded about
30.4 million shares, while the mean was 36.3 million, reflecting a right-skewed distribution with a
long tail of high-volume days. About 54% of sessions traded between 20 and 40 million shares, and 89%
traded below 60 million. The busiest session reached 319.3 million shares on April 29, 2011, more than
ten times the median.

The extreme days are concentrated in the earlier part of the sample. The top five volume sessions all
occurred between 2010 and 2014, and annual average volume declined from 63.1 million shares in 2010 to
20.4 million in 2024. This likely reflects changes in ownership, index inclusion, market structure, or
corporate actions, but the dataset alone does not establish the cause. What the board can take from the
chart is that liquidity has become thinner over time, even as the share price has risen.

The implication is that execution risk deserves attention. Lower typical volume can mean wider price
impact for large transactions and greater sensitivity to flows. Treasury, investor relations, and any
capital-markets activity should be planned with current liquidity conditions in mind, rather than
assuming the depth observed in the early sample.

## Closing

Taken together, the five charts describe a stock with a strong long-run record, a recent loss of
short-term momentum, moderate sensitivity between price and volume, and a return profile with
meaningful tail risk. The board's job is not to react to every daily move, but to use these patterns
to set realistic expectations, maintain robust risk controls, and ensure that liquidity and
communication plans are proportionate to the market environment.

Thank you for your attention. I welcome your questions and discussion.

---

*Prepared from the supplied daily stock dataset. Returns are calculated from closing prices; moving
averages use 50 and 200 trading-day windows. Figures are rounded for presentation.*
