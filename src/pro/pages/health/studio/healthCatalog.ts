/**
 * The Health studio's plan and batches 1–4 (docs/pro-ui/HEALTH.md). Owner, 2026-11-29: a professional health page in
 * the spirit of Apple Health, Samsung Health, Oura, Google Fit and Whoop, on the iPhone's companion-app sensors;
 * a Today summary then Activity, Heart and Body tabs; HAD's own scores; concepts per section, picked in the studio.
 */
import type { ComponentType } from 'react';
import type { HealthToday } from '../../../lib/health/model';
import { TodayBars, TodayClock, TodayNumber, TodayRings } from './TodayConcepts';
import { ScoreContributors, ScoreDials, ScoreWeek } from './ScoreConcepts';
import { VitalsHighlights, VitalsRanges, VitalsTiles } from './VitalsConcepts';
import { TrendBars, TrendCalendar, TrendTrio } from './ActivityTrendConcepts';
import { EnergyBars, EnergyCompare, EnergyRingCalendar } from './EnergyConcepts';
import { MotionDonut, MotionLanes, MotionStory } from './MotionConcepts';
import { HeartBands, HeartDay, HeartTrend } from './HeartRateConcepts';
import { HrvBand, HrvNote, HrvWeek } from './HrvConcepts';
import { FitnessChanges, FitnessTrends, FitnessYear } from './FitnessConcepts';
import { WeightChanges, WeightLog, WeightTrend } from './WeightConcepts';
import { CompositionSplit, CompositionTiles, CompositionTrend } from './CompositionConcepts';

export type ConceptId = 'A' | 'B' | 'C' | 'D';
export interface Concept {
  id: ConceptId;
  name: string;
  idea: string;
  strengths: string[];
  tradeoffs: string[];
  Component: ComponentType<{ t: HealthToday }>;
}
export interface Part {
  id: string;
  batch: number;
  title: string;
  reads: string;
  concepts: Concept[];
  recommended: ConceptId;
  why: string;
  chosen?: ConceptId | 'mix';
}

export const HEALTH_PARTS: Part[] = [
  {
    id: 'today',
    batch: 1,
    title: 'Today’s activity',
    reads: 'Move (active energy), Exercise and Steps against their goals, steps hour by hour, distance, flights climbed and resting energy',
    recommended: 'A',
    chosen: 'C',
    why: 'The rings say "how is my day going" in one look and are what most people already read; the legend carries the exact numbers. The clock (C) is the most distinctive if you want HAD to look unlike the phone apps.',
    concepts: [
      {
        id: 'A',
        name: 'Rings',
        Component: TodayRings,
        idea: 'Three concentric rings (Kokonut’s activity rings): Move, Exercise, Steps. A ring that passes its goal starts a second lap on top. The numbers sit beside the rings, the rest under.',
        strengths: ['Readable at a glance, familiar from the Watch', 'Laps show a big day without a bigger chart', 'Compact: works on a phone'],
        tradeoffs: ['Doesn’t say when in the day you moved', 'Rings are hard to compare exactly; the legend does that']
      },
      {
        id: 'B',
        name: 'Goal bars',
        Component: TodayBars,
        idea: 'A thick bar per goal with the number large and what’s left to go (Samsung Health, Google Fit). Past the goal a darker second bar shows how far over, with a "Goal met" pill.',
        strengths: ['Most exact: easy to compare the three', 'Says what is left in words', 'Scales to more goals later'],
        tradeoffs: ['Plainer, less of a hero', 'Takes more height on a phone']
      },
      {
        id: 'C',
        name: '24-hour clock',
        Component: TodayClock,
        idea: 'The day as a clock (bklit radial chart): a bar per hour for steps, midnight at the top, hours to come faint. Total steps in the middle; Move and Exercise beside it with the busiest hour.',
        strengths: ['Shows the rhythm of the day', 'Distinctive, unlike the phone apps', 'The hour now is always visible'],
        tradeoffs: ['Only steps have hours (the other sensors give daily totals)', 'Hour bars are read roughly, not exactly']
      },
      {
        id: 'D',
        name: 'Big number',
        Component: TodayNumber,
        idea: 'Steps as one large number with its share of the goal, today’s hours as a bar chart under it (Oura), Move and Exercise as two small tiles.',
        strengths: ['Most readable from across the room', 'The bar chart is exact and scrubbable', 'Simple to build on'],
        tradeoffs: ['Steps lead; Move and Exercise are secondary', 'Less of a summary of the three goals']
      }
    ]
  },
  {
    id: 'scores',
    batch: 1,
    title: 'Your scores',
    reads: 'HAD’s own Readiness (HRV, resting heart rate and breathing against your 30 days), Activity (the three goals) and Load (today’s active energy against your usual), each with how it’s worked out',
    recommended: 'B',
    chosen: 'B',
    why: 'Own scores only earn trust when you can see what made them; B shows every contributor against your usual range. A is the quickest read if you prefer Whoop’s dials and trust the numbers.',
    concepts: [
      {
        id: 'A',
        name: 'Three dials',
        Component: ScoreDials,
        idea: 'Readiness, Activity and Load as three dials side by side (Whoop), each with its word under it; how each is worked out in a line below.',
        strengths: ['Quickest read of the day', 'Even on a phone the three fit side by side', 'The standard pro dial'],
        tradeoffs: ['What made a score is only described, not shown', 'Dials take height for one number each']
      },
      {
        id: 'B',
        name: 'Contributors',
        Component: ScoreContributors,
        idea: 'Chosen with A’s dial in each card’s top right corner (owner, 2026-11-29). A card per score: its word and the dial, then each contributor with its value, a bar for its share and your usual range or goal (Oura).',
        strengths: ['Explains every score', 'Shows your usual range, so the number means something', 'Each card can open its tab'],
        tradeoffs: ['Most text', 'Three cards stack tall on a phone']
      },
      {
        id: 'C',
        name: 'Week trend',
        Component: ScoreWeek,
        idea: 'Today’s three scores as tiles over a line chart of the last seven days (Garmin), so a dip reads against the week.',
        strengths: ['Shows direction, not just today', 'Exact numbers on scrub', 'Compact'],
        tradeoffs: ['Contributors aren’t shown', 'Three lines on one chart can cross']
      }
    ]
  },
  {
    id: 'vitals',
    batch: 1,
    title: 'Vitals at a glance',
    reads: 'resting and walking heart rate, heart rate variability, breathing rate, VO₂ max and weight, each with your usual range from the last 30 days and its trend',
    recommended: 'B',
    chosen: 'A',
    why: 'Ranges answer "is this normal for me?" directly, which a sparkline only hints at. A is the denser grid if you want more on one screen; C reads best on a calm wall display.',
    concepts: [
      {
        id: 'A',
        name: 'Sparkline tiles',
        Component: VitalsTiles,
        idea: 'A tile per vital: value, the change against your usual with an arrow, and its last 30 days as a sparkline (Samsung Health).',
        strengths: ['Six vitals in one row on a desktop', 'Trend and value together', 'Two columns on a phone'],
        tradeoffs: ['The usual range is a word, not drawn', 'Sparklines have no scale']
      },
      {
        id: 'B',
        name: 'Usual ranges',
        Component: VitalsRanges,
        idea: 'A row per vital: name, value and a track of your 30-day spread with your usual band darker and today as a dot (Apple Health’s ranges).',
        strengths: ['Answers "is this normal for me?"', 'Exact range in numbers', 'Calm and scannable'],
        tradeoffs: ['No trend over time', 'Taller than tiles']
      },
      {
        id: 'C',
        name: 'Highlights',
        Component: VitalsHighlights,
        idea: 'What stands out comes first as up to three sentences with their chart ("Your HRV is 61 ms, above your usual 47 ms"); the steady vitals follow as small chips (Apple Health highlights).',
        strengths: ['Tells you what to notice', 'Quiet on an ordinary day', 'Reads well on a wall display'],
        tradeoffs: ['Order changes day to day', 'Steady vitals get less room']
      }
    ]
  },
  {
    id: 'trends',
    batch: 2,
    title: 'Steps, distance & flights',
    reads: 'steps (by the hour today), walking + running distance and flights climbed, per day for up to a year, against the steps goal',
    recommended: 'A',
    chosen: 'C',
    why: 'One chart with a metric and range switch covers every question ("how was this month?") in the least room, and the day view reuses the hourly steps. B is the most motivating for streaks; C is best if you rarely switch.',
    concepts: [
      {
        id: 'A',
        name: 'Range bars',
        Component: TrendBars,
        idea: 'Steps, Distance or Flights over a day, week, month or year as bars (Apple Health), the daily average large, and how many days met the steps goal. A year shows each month’s daily average.',
        strengths: ['Every range in one card', 'Exact on scrub', 'The same pattern can serve Heart and Body'],
        tradeoffs: ['One metric at a time', 'Two switches to learn']
      },
      {
        id: 'B',
        name: 'Year calendar',
        Component: TrendCalendar,
        idea: 'The last year of steps as a calendar, a square a day shaded by its share of the goal (bklit heatmap style), with your streak, best day and days the goal was met.',
        strengths: ['A year in one look', 'Streaks and gaps stand out', 'Distinctive'],
        tradeoffs: ['Steps only', 'Shades are read roughly; scroll sideways on a phone']
      },
      {
        id: 'C',
        name: 'Three small charts',
        Component: TrendTrio,
        idea: 'Steps, distance and flights for this week side by side, each with its total, daily average and the change against last week (Google Fit).',
        strengths: ['All three at once', 'Says if you are doing more or less', 'No switches'],
        tradeoffs: ['Only this week', 'Three charts stack tall on a phone']
      }
    ]
  },
  {
    id: 'energy',
    batch: 2,
    title: 'Energy & exercise',
    reads: 'active energy, resting energy and exercise minutes per day, against the Move and Exercise goals',
    recommended: 'B',
    chosen: 'B',
    why: 'Rings by day carry all three goals and make streaks obvious, the thing these numbers are most used for. A is the exact view with ranges; C reads quickest if you only want "more or less than last week".',
    concepts: [
      {
        id: 'A',
        name: 'Paired bars',
        Component: EnergyBars,
        idea: 'Active energy with resting energy beside it, then exercise minutes, over a week, month or year, with the daily averages on top and the days you reached the exercise goal.',
        strengths: ['Exact, every range', 'Shows active against resting', 'Same range switch as steps'],
        tradeoffs: ['Two charts in one card', 'Streaks aren’t shown']
      },
      {
        id: 'B',
        name: 'Ring calendar',
        Component: EnergyRingCalendar,
        idea: 'The last four weeks as small rings, a day each (Apple Fitness history), with your Move streak, all-rings streak and days with every ring closed.',
        strengths: ['Matches today’s goals', 'Streaks at a glance', 'Motivating'],
        tradeoffs: ['Four weeks only', 'Small rings are read roughly']
      },
      {
        id: 'C',
        name: 'This week vs last',
        Component: EnergyCompare,
        idea: 'Active energy, exercise and resting energy as this week’s daily average against last week’s, with the change in words.',
        strengths: ['Answers "more or less?" directly', 'Calm and compact', 'Good on a wall display'],
        tradeoffs: ['No day-by-day view', 'Two weeks only']
      }
    ]
  },
  {
    id: 'motion',
    batch: 2,
    title: 'Pace & motion',
    reads: 'the companion app’s Activity sensor today (still, walking, running, cycling, driving) and the average active pace with its last 30 days',
    recommended: 'A',
    chosen: 'A',
    why: 'Lanes show both when and how long, which the sensor’s history is good at, and fit one card with pace under it. B is the quickest read of how the day was spent; C reads like a diary.',
    concepts: [
      {
        id: 'A',
        name: 'Day lanes',
        Component: MotionLanes,
        idea: 'A lane per kind of motion across the day (00–24) with each stretch drawn where it happened and the time in each beside; pace with its last 30 days under.',
        strengths: ['Shows when and how long', 'One card', 'The time now is marked'],
        tradeoffs: ['Short walks are thin', 'Lanes need some width']
      },
      {
        id: 'B',
        name: 'Time donut',
        Component: MotionDonut,
        idea: 'The day’s time as a donut by kind with the time on the move in the middle, and pace over the last 30 days as a line chart.',
        strengths: ['Quickest read of the day', 'Exact pace trend', 'Legend has the numbers'],
        tradeoffs: ['Doesn’t say when', 'Still time dominates the donut']
      },
      {
        id: 'C',
        name: 'Story list',
        Component: MotionStory,
        idea: 'Today’s moves as a list ("Walking for 25 min, 07:20–07:45"), still stretches left out, with pace and distance beside.',
        strengths: ['Reads like a diary', 'Exact times', 'Simple on a phone'],
        tradeoffs: ['Gets long on a busy day', 'No overall picture']
      }
    ]
  },
  {
    id: 'heart',
    batch: 3,
    title: 'Heart rate',
    reads: 'today’s heart rate readings (the sensor’s history), the latest one, and resting and walking heart rate per day',
    recommended: 'A',
    chosen: 'A',
    why: 'Hourly ranges show the whole day’s readings at once, with the resting line for scale, as Apple Health does; the chips carry the averages. B suits workouts; C is the long view.',
    concepts: [
      {
        id: 'A',
        name: 'Day ranges',
        Component: HeartDay,
        idea: 'Each hour of today as a bar from its lowest to its highest reading (Apple Health), your resting heart rate as a dashed line, the latest reading large with today’s range, resting and walking beside it.',
        strengths: ['The whole day in one chart', 'Shows walks and runs as they happened', 'Exact range on hover'],
        tradeoffs: ['Today only', 'Readings are sparse at rest, so quiet hours are thin']
      },
      {
        id: 'B',
        name: 'Time in bands',
        Component: HeartBands,
        idea: 'How long today was spent low, everyday, raised and high, as one bar and four tiles (Whoop, Garmin). Fixed bands, since HAD doesn’t know your age.',
        strengths: ['Says how active the day really was', 'Good after a workout', 'Compact'],
        tradeoffs: ['Doesn’t say when', 'Bands are generic, not personal']
      },
      {
        id: 'C',
        name: '30-day trend',
        Component: HeartTrend,
        idea: 'The latest reading large, then resting and walking heart rate over the last 30 days as two lines.',
        strengths: ['Shows the direction', 'Both averages together', 'Exact on scrub'],
        tradeoffs: ['Today’s readings aren’t drawn', 'Overlaps the vitals tiles on Today']
      }
    ]
  },
  {
    id: 'hrv',
    batch: 3,
    title: 'Heart rate variability',
    reads: 'HRV per day and today against your usual range (your last 30 days)',
    recommended: 'A',
    chosen: 'A',
    why: 'HRV only means something against your own range, and the band shows both the range and the trend in one chart. B is the clearest week; C explains it best for someone new to HRV.',
    concepts: [
      {
        id: 'A',
        name: 'Usual band',
        Component: HrvBand,
        idea: 'The last 30 days as a line over your usual range shaded behind it (Apple Health), today as the last dot, its word (higher, usual, lower) above.',
        strengths: ['Range and trend together', 'Same pattern can serve breathing and weight', 'Calm'],
        tradeoffs: ['Day-to-day values read roughly', 'Needs a week of readings']
      },
      {
        id: 'B',
        name: 'Week bars',
        Component: HrvWeek,
        idea: 'This week as bars over the usual band, each coloured above, usual or below (Whoop), with the value on top.',
        strengths: ['Exact values', 'Colour says which days to notice', 'Readable from across the room'],
        tradeoffs: ['A week only', 'Three colours to learn']
      },
      {
        id: 'C',
        name: 'Sentence first',
        Component: HrvNote,
        idea: 'Today in a sentence ("Your HRV is 37 ms, below your usual 40–51 ms"), its place on your range, and what tends to move it (Oura).',
        strengths: ['Explains HRV to anyone', 'Quiet on an ordinary day', 'Small'],
        tradeoffs: ['No trend', 'Advice is general, not from your data']
      }
    ]
  },
  {
    id: 'fitness',
    batch: 3,
    title: 'Breathing & cardio fitness',
    reads: 'breathing rate per night against your usual range, VO₂ max over the year, and walking and resting heart rate for comparison',
    recommended: 'A',
    chosen: 'A',
    why: 'Two trend cards fit the two measures: breathing is about steadiness (a band), VO₂ max about slow change (a year line). B is the analyst’s view; C makes cardio fitness the hero.',
    concepts: [
      {
        id: 'A',
        name: 'Two trends',
        Component: FitnessTrends,
        idea: 'Breathing rate over 30 days on its usual band, and VO₂ max by month for a year with its change over 90 days, side by side.',
        strengths: ['Each measure on the scale it needs', 'Reuses the usual band', 'Two cards fit a phone'],
        tradeoffs: ['Two cards for two numbers', 'VO₂ max moves slowly, so the line is flat most weeks']
      },
      {
        id: 'B',
        name: 'Changes table',
        Component: FitnessChanges,
        idea: 'VO₂ max, breathing, walking and resting heart rate now, against 30 days, 90 days and a year ago (weekly averages), green where it moved the better way.',
        strengths: ['Most information in least room', 'Shows slow progress clearly', 'No chart to read'],
        tradeoffs: ['Numbers only', 'Needs a year of history for the last column']
      },
      {
        id: 'C',
        name: 'Fitness year',
        Component: FitnessYear,
        idea: 'VO₂ max large with the last 12 months as bars, then breathing rate as a small range track under it.',
        strengths: ['Cardio fitness as the hero', 'Months read exactly', 'Breathing still there'],
        tradeoffs: ['Bars start near the lowest month, not zero', 'Breathing gets little room']
      }
    ]
  },
  {
    id: 'weight',
    batch: 4,
    title: 'Weight',
    reads: 'the weigh-ins in the history (a scale is used on some days only) and the latest one',
    recommended: 'A',
    chosen: 'A',
    why: 'Weigh-ins are noisy; points with a smoothed line show the real direction without hiding the readings, as Withings and Apple Health do. B is quickest for "am I going the right way?"; C suits a daily weigher.',
    concepts: [
      {
        id: 'A',
        name: 'Trend & weigh-ins',
        Component: WeightTrend,
        idea: 'Weigh-ins as faint points over 30 days, 90 days or a year, with a line through the average of the last seven; the latest weigh-in large with its change over 30 and 90 days.',
        strengths: ['Shows the direction, not the noise', 'Every weigh-in still visible', 'Three ranges'],
        tradeoffs: ['The line lags a real change by a few weigh-ins', 'A switch to learn']
      },
      {
        id: 'B',
        name: 'Changes',
        Component: WeightChanges,
        idea: 'The latest weigh-in large, its change over a week, a month, three months and a year as four tiles, and the year as a sparkline.',
        strengths: ['Answers "which way am I going?"', 'Compact', 'No chart to read'],
        tradeoffs: ['Sparkline has no scale', 'Changes from single weigh-ins can be noisy']
      },
      {
        id: 'C',
        name: 'Weigh-in log',
        Component: WeightLog,
        idea: 'The last eight weigh-ins as a list, each with its change from the one before, and how many this month.',
        strengths: ['Exact', 'Reads like the scale’s own app', 'Simple on a phone'],
        tradeoffs: ['No trend', 'Day-to-day changes are mostly water']
      }
    ]
  },
  {
    id: 'composition',
    batch: 4,
    title: 'Composition',
    reads: 'body fat %, lean body mass and BMI from your weight and height, from the latest smart-scale weigh-in',
    recommended: 'A',
    chosen: 'mix',
    why: 'Splitting the weight into lean and fat says what it is made of, and BMI on its scale (with the caveat) gives the standard reference. B adds the trend per measure; C is best if you are training to change composition.',
    concepts: [
      {
        id: 'A',
        name: 'Split & BMI',
        Component: CompositionSplit,
        idea: 'Chosen with a 90-day sparkline next to each value (owner, 2026-11-29). Lean mass, body fat and BMI as numbers, your weight as one bar split into lean and fat kilograms (Withings), then BMI on the WHO scale with a line on what it can’t tell.',
        strengths: ['What the weight is made of, at a glance', 'BMI with its context', 'One card'],
        tradeoffs: ['Latest only, no trend', 'BMI bands are adult and generic']
      },
      {
        id: 'B',
        name: 'Three tiles',
        Component: CompositionTiles,
        idea: 'Body fat, lean mass and BMI as tiles, each with its change over 90 days and a year as a sparkline (Samsung Health).',
        strengths: ['Trend per measure', 'Fits a row on desktop', 'Same pattern as the vitals tiles'],
        tradeoffs: ['No split of the weight', 'Sparklines have no scale']
      },
      {
        id: 'C',
        name: 'Fat & lean trend',
        Component: CompositionTrend,
        idea: 'Fat mass and lean mass in kilograms over 90 days as two lines, with how each changed since the first weigh-in.',
        strengths: ['Shows recomposition the weight hides', 'Exact on scrub', 'Same unit for both lines'],
        tradeoffs: ['Lean mass dwarfs fat mass on one scale', 'Needs regular weigh-ins']
      }
    ]
  }
];

export interface Batch {
  id: number;
  title: string;
  status: 'review' | 'next' | 'later' | 'chosen';
  parts: { name: string; note: string }[];
}
export const HEALTH_BATCHES: Batch[] = [
  {
    id: 1,
    title: 'Today (summary)',
    status: 'chosen',
    parts: [
      { name: 'Today’s activity', note: 'Chosen: C, the 24-hour clock' },
      { name: 'Your scores', note: 'Chosen: B, contributors, with A’s dial top right' },
      { name: 'Vitals at a glance', note: 'Chosen: A, sparkline tiles' }
    ]
  },
  {
    id: 2,
    title: 'Activity tab',
    status: 'chosen',
    parts: [
      { name: 'Steps, distance & flights', note: 'Chosen: C, three small charts' },
      { name: 'Energy & exercise', note: 'Chosen: B, ring calendar' },
      { name: 'Pace & motion', note: 'Chosen: A, day lanes' }
    ]
  },
  {
    id: 3,
    title: 'Heart tab',
    status: 'chosen',
    parts: [
      { name: 'Heart rate', note: 'Chosen: A, day ranges' },
      { name: 'Heart rate variability', note: 'Chosen: A, usual band' },
      { name: 'Breathing & cardio fitness', note: 'Chosen: A, two trends' }
    ]
  },
  {
    id: 4,
    title: 'Body tab',
    status: 'chosen',
    parts: [
      { name: 'Weight', note: 'Chosen: A, trend & weigh-ins' },
      { name: 'Composition', note: 'Chosen: A, split & BMI, with a sparkline next to each value' }
    ]
  }
];
