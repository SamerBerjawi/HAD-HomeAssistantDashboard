# Health page: designed together in the studio

Status: **all four batches chosen; the live page is built (`pages/ProHealth.tsx`, data in `lib/health/live.ts` and `hooks/useHealthHome.ts`), 2026-11-29. Not yet checked against a real iPhone.**

Owner, 2026-11-29: "build a professional health app, looking at Apple Health, Samsung Health, Oura, Google
Health, Whoop and other designs … a lot of charts and numbers, refer to bklit and kokonutui for the charts.
Let's start designing together."

## Decisions (owner, 2026-11-29)

| Question | Choice |
|---|---|
| Structure | **A Today summary, then tabs: Activity, Heart, Body**, each with day / week / month / year charts. |
| Scores | **HAD's own scores** (Readiness, Activity, Load), each showing how it's worked out. Not a medical measure. |
| Today's hero | **See all four**: rings, goal bars, 24-hour clock, big number + chart. |
| Process | **Studio, concepts per section**, like the System & Network studio. Picks are copied into the chat. |

## Data: what the iPhone reports

From the companion app (`sensor.<phone>_*`). Activity: steps (`health_steps`, or `steps`), active and resting energy,
exercise time, walking + running distance, flights climbed (and the phone's floors ascended / descended), average
active pace, activity (motion type). Heart: heart rate, resting and walking average, heart rate variability, respiratory
rate. Fitness: VO₂ max. Body: weight, height, body fat %, lean body mass. Also pressure (barometer).

**Not reported, so the page has none of it:** sleep, blood oxygen, workouts, blood pressure, temperature. Without an
Apple Watch, only steps, distance and flights exist: every concept shows what's missing and why, and never draws a zero.

History comes from the recorder (long-term statistics); the existing classic `services/healthDiscovery.ts` and
`services/haHealthStatistics.ts` find the sensors and fetch it. The live page will reuse them. Today's heart rate
readings (Heart tab) and today's motion spans (Activity tab) come from the state history of the heart rate and activity
sensors, not the statistics.

## HAD's scores (`src/pro/lib/health/scores.ts`, tested in `tests/healthScores.test.ts`)

Baselines are your own last 30 days, at least 7 readings. "Usual range" is one standard deviation either side of
your average (floored at 3% so a very steady metric doesn't flag small changes).

- **Readiness**: heart rate variability (weight ½), resting heart rate (⅓) and breathing rate (the rest) against
  your baseline. Your usual reads 70; higher HRV and lower resting HR lift it, breathing scores best when steady.
  80+ Ready, 60+ Steady, below Take it easy.
- **Activity**: the average of today's goals reached (Move, Exercise, Steps), each counted up to 100%.
- **Load**: today's active energy against your average day: 50 is usual, 100 is twice that.

## Charts

bklit and Kokonut UI, adapted onto the pro tokens (ECharts and React Flow were tried on the router tab and dropped):
`ui/kokonutui/ActivityRings.tsx` (Kokonut Apple Activity Card rings, laps past the goal), `ui/bklit/DayClock.tsx`
(bklit radial chart as a 24-hour clock), and the existing pro bklit `BarChart`, `LineChart`, `ArcGauge`.
Shared parts: `pages/health/healthKit.tsx` (metric colours, vitals, sparkline, usual-range track).

Studio: dev builds only, `/?studio=health`. Code: `src/pro/pages/health/studio/`. Samples: an ordinary evening after a
short night (low HRV), a big day (every goal passed, a second Move lap), an iPhone without an Apple Watch.

## Batches

| Batch | Part | Concepts | Recommended | Chosen |
|---|---|---|---|---|
| 1 · Today | Today's activity | A Rings · B Goal bars · C 24-hour clock · D Big number | A | **C** 24-hour clock |
| 1 · Today | Your scores | A Three dials · B Contributors · C Week trend | B | **B** Contributors, with A's dial in each card's top right corner |
| 1 · Today | Vitals at a glance | A Sparkline tiles · B Usual ranges · C Highlights | B | **A** Sparkline tiles |
| 2 · Activity tab | Steps, distance & flights | A Range bars · B Year calendar · C Three small charts | A | **C** Three small charts |
| 2 · Activity tab | Energy & exercise | A Paired bars · B Ring calendar · C This week vs last | B | **B** Ring calendar |
| 2 · Activity tab | Pace & motion | A Day lanes · B Time donut · C Story list | A | **A** Day lanes |
| 3 · Heart tab | Heart rate | A Day ranges · B Time in bands · C 30-day trend | A | **A** Day ranges |
| 3 · Heart tab | Heart rate variability | A Usual band · B Week bars · C Sentence first | A | **A** Usual band |
| 3 · Heart tab | Breathing & cardio fitness | A Two trends · B Changes table · C Fitness year | A | **A** Two trends |
| 4 · Body tab | Weight | A Trend & weigh-ins · B Changes · C Weigh-in log | A | **A** Trend & weigh-ins |
| 4 · Body tab | Composition | A Split & BMI · B Three tiles · C Fat & lean trend | A | **A** Split & BMI, with a 90-day sparkline next to each value |
