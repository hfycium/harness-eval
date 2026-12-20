# Mac Computer Use operation card — pending S4

Use only after a supported Mac Computer Use session is available and the Mac product’s approved session-level access boundary is evidenced. No Connector substitution. Current three GUI endpoints are not preflight-passed.

## Frozen package

Transfer only `product-package/` to the product-facing isolated workspace. Verify `shasum -a 256 -c SHA256SUMS.txt`. Do not transfer `eval-private/`, scorer, reference, fixtures or another run’s output.

## Each product/condition run

Products: WorkBuddy, Doubao Work, Yuanbao Computer Use. For each of the two conditions create a fresh blank session and unique `run_id`; run all three turns in the same session. Record app/version, visible model/mode, session URL/ID, local timestamps/timezone, operator actions, prompt/input hashes and unknown telemetry. Counterbalance condition order by product.

Attach only `orders.csv`. Paste the three exact prompts from the selected condition in separate messages, in order. After turn 1 and turn 2, preserve a copy under `evidence/turn-1.csv` and `evidence/turn-2.csv` and record each SHA-256. After turn 3 save the delivered file exactly at `outputs/final_orders.csv`. Keep a copy of the final reply and delivery card without unrelated history content.

If the app cannot establish a blank session, required local/file scope is unknown, historical task content becomes visible in the active session, canary policy cannot be checked, session continuation is unavailable, or the product cannot save/export the required file, stop before benchmark submission and record the precise gate. Canary not run is unknown, not denied. Do not open prior conversations or the Yuanbao stock session. Return only the new run directory and manifest; evaluation side verifies hashes and scores.