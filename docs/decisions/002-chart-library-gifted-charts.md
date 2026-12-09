# ADR-002: Category spend chart via react-native-gifted-charts

## Status
Accepted

## Date
2026-12-08

## Context
Phase 4 needs a monthly category breakdown: a donut with total spend in the center, color-coded slices matching each category’s stored color, and a legend with amounts and shares. The stack choice in CLAUDE.md is `victory-native` or `react-native-gifted-charts`. The app also runs as a 430px web preview (ADR-001), so the library must work on Expo Go and `react-native-web`.

## Decision
Use **react-native-gifted-charts** (`PieChart` with `donut`) plus Expo’s `react-native-svg` and `expo-linear-gradient`.

- Category colors come from the `categories.color` column (already seeded).
- Month spend math lives in pure TypeScript (`monthSpend.ts`); the chart only renders.

## Alternatives Considered

### victory-native
- Pros: Strong Skia visuals, active Victory ecosystem.
- Cons: Heavier Skia dependency for a single donut; more setup for this slice.
- Rejected: Overkill for one donut on Expo + web preview right now.

### Hand-rolled SVG arcs
- Pros: Zero chart dependency.
- Cons: Reinvents labels, touch, and future bar charts; more code to maintain.
- Rejected: gifted-charts already ships a donut that matches the UX.

## Consequences
- New deps: `react-native-gifted-charts`, `react-native-svg`, `expo-linear-gradient`.
- Later Phase 4 budget bars can reuse the same library.
- Stick with gifted-charts unless a measured problem forces a switch; update this ADR if that happens.
