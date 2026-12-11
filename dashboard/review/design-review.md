# Harness Dashboard Design Review

Date: 2026-12-08
Target: `http://localhost:8765/dashboard/`
Classification: app UI

## First impression

The page reads as an evaluation comparison dashboard. The five-product matrix is the main visual anchor. Before the polish, nested borders and small labels made rows feel uneven and slowed cross-product scanning.

## Fixes applied

- Restored distinct product cards with softly tinted instance cards; aligned tc1–tc3 rows without a flat spreadsheet-like surface.
- Increased secondary type sizes and darkened muted text for readability.
- Kept semantic status colors paired with text labels.
- Preserved the desktop topic rail and compact narrow-screen topic selector; narrow product results stack without page-level horizontal overflow.

## Verification

- Edge desktop screenshot at 1440×900: all five products and three instance rows visible together.
- Edge narrow screenshot at 390×844: topic selector is visible, topic rail is hidden, results stack and page width stays 390px.
- Browser interaction check: selected 160-6 from the topic rail, opened its collection exception detail, confirmed five product columns and evidence section.
- `node --check` passed for the inline page script.
- Screenshots: `desktop-after.png`, `mobile-after.png`.

## Remaining notes

- The current dataset contains four topics; the topic list will include more as dashboard data is added.
- Token detail remains behind the instance detail panel to keep the comparison compact.

## Scores

Design: B. The comparison hierarchy and responsive behavior are clear; data is still manually maintained.
AI slop: B. The palette is restrained and layout is task-oriented; repeated rows serve the comparison task.

