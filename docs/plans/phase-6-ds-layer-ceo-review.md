# Phase 6 — office-hours + CEO review (DS layer)

Date: 2026-12-10  
Repo: pocket-ledger  
Context: Phases 0–5b shipped (manual entry, month view, CSV, Plaid sync). Next is the portfolio centerpiece: normalization → categorizer → forecast → anomalies → insights.

**No roadmap changes are applied here.** Abdullah decides what to keep.

## What the DS plan claims (Phases 6–10)

| Layer | Plan |
|---|---|
| Normalize | Strip store #s, locations, `SQ *` / `TST*` prefixes; Python + TS parity |
| Categorizer | Baseline (keywords / merchant history) then TF-IDF char n-grams + logistic regression; JSON export; on-device TS inference; parity tests |
| Forecast | Backtest baseline vs smoothing vs day-of-week; ship winner in TS |
| Anomalies | Robust z-score (median + MAD) + large first-time merchant |
| Insights | 3–5 plain sentences from numbers — **no LLM** |
| Inference | Train in Python (`ml/`); run on phone (`src/ml/`); **no model server** |
| Honesty | Metrics only from scripts → `ml/reports/`; say dataset size/source; keep baseline if it wins |

## Challenges (office-hours + CEO lens)

1. **Cold start is real.** Until Abdullah (and maybe Fatime) correct suggestions, training labels are synthetic + one person's history. A resume “macro-F1 = X” from synthetic only is weak. Plan already says re-eval on real git-ignored data — that gate must stay hard.

2. **Baseline may beat the model.** Keyword / most-frequent-merchant is often enough for a personal ledger. If LR loses, shipping the baseline *is* the honest story — and still interviewable. Do not force TF-IDF into the app for portfolio theater.

3. **Normalization is the highest ROI slice.** Messy bank strings (`SQ *TIM HORTONS 123`) poison both rules and ML. Phase 6 alone (normalize + fill `merchant_clean`) already improves CSV/Plaid UX before any model.

4. **Plaid rows arrive uncategorized.** Sync just shipped with `category_id = null`. Users will feel that gap. Categorizer UI on import/manual is planned in Phase 7; consider whether Plaid sync should call the same suggestion path once the model exists — not before.

5. **Forecast needs enough days.** Day-of-week methods look clever with thin history; baseline “so far ÷ elapsed × month” is the resume-safe comparator. Keep the backtest; do not promise “AI forecast” in copy.

6. **Scope trap: “just add an LLM.”** Insights are template sentences on purpose. An LLM would muddy the portfolio story (explainability, cost, privacy) and fight CLAUDE honesty rules. Keep no-LLM.

7. **Phase 6–10 is long for internship timelines.** IBM-style apps care that you *measured* something. A thinner path that still looks strong: **normalize → baseline categorizer + eval report → one forecast backtest report → 2–3 insight templates**. Full LR + anomalies can follow if time allows.

8. **Parity tests are non-negotiable.** Python/TS drift is how on-device ML dies quietly. Keep them even if the model is the baseline (same feature path).

## Recommendations (needs Abdullah’s OK before applying)

| # | Suggestion | Default if no reply |
|---|------------|---------------------|
| 1 | Keep train-in-Python / infer-on-phone / no model server | Keep |
| 2 | Keep baselines-first; ship baseline if it beats LR; say so in README/`ml/reports/` | Keep |
| 3 | Do Phase 6 (normalize + `merchant_clean`) fully before any categorizer training | Keep (already ordered) |
| 4 | Do **not** add an LLM for insights in v1 | Keep (no change) |
| 5 | Optional cut: if time is tight after Phase 7 baseline eval, skip LR export and ship baseline + forecast + insights; park full TF-IDF for a “stretch” note in the plan | **No cut** until Abdullah says so |
| 6 | After first real-data categorizer report exists, add one roadmap note: “Plaid sync uses same suggest path as import” (implementation later) | Checklist note only |
| 7 | Evaluation reports must name dataset (synthetic N=… vs real git-ignored N=…, date range) — already in ground rules; reinforce in Phase 6 plan write-up | Keep |

## Decision (2026-12-10)

Abdullah: **keep DS plan as written** (defaults in the table above).

Phases 6–10 stay as in `CLAUDE.md`. Next coding slice: Python `ml/` package setup.
