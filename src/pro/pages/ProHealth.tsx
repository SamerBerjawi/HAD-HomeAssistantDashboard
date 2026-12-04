/**
 * Pro Health page (docs/pro-ui/HEALTH.md): the studio's chosen parts on the iPhone's companion-app data, as a Kokonut
 * SmoothTab of Today, Activity, Heart and Body. Loading, not set up and "HA unreachable" page states, as the System page's.
 * Since 2026-11-30 the tabs are sections of cards the user arranges with Customize page (`CustomPage`).
 */
import type { ReactNode } from 'react';
import { HeartCheckIcon } from '@hugeicons/core-free-icons';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { useHealthHome } from '../hooks/useHealthHome';
import type { HealthToday } from '../lib/health/model';
import { CustomPage, type PageCard, type PageSection } from './layout/CustomPage';
import { NotSetUp, PageLoading, Unreachable } from './system/pageStates';
// shortcut: the page renders the studio's chosen concept components in place; move them out of studio/ if the studio is retired.
import { CompositionSplit } from './health/studio/CompositionConcepts';
import { EnergyRingCalendar } from './health/studio/EnergyConcepts';
import { FitnessTrends } from './health/studio/FitnessConcepts';
import { HeartDay } from './health/studio/HeartRateConcepts';
import { HrvBand } from './health/studio/HrvConcepts';
import { MotionLanes } from './health/studio/MotionConcepts';
import { ScoreContributors } from './health/studio/ScoreConcepts';
import { TodayClock } from './health/studio/TodayConcepts';
import { TrendTrio } from './health/studio/ActivityTrendConcepts';
import { VitalsTiles } from './health/studio/VitalsConcepts';
import { WeightTrend } from './health/studio/WeightConcepts';

type Tab = 'today' | 'activity' | 'heart' | 'body';
const SECTIONS: PageSection[] = [
  { id: 'today', title: 'Today', bare: true },
  { id: 'activity', title: 'Activity', bare: true },
  { id: 'heart', title: 'Heart', bare: true },
  { id: 'body', title: 'Body', bare: true }
];
const PARTS: Record<Tab, [string, string, (p: { t: HealthToday }) => ReactNode][]> = {
  today: [['clock', 'Day clock', TodayClock], ['score', 'Score', ScoreContributors], ['vitals', 'Vitals', VitalsTiles]],
  activity: [['motion', 'Movement', MotionLanes], ['trends', 'Activity trends', TrendTrio], ['energy', 'Energy rings', EnergyRingCalendar]],
  heart: [['heart', 'Heart rate', HeartDay], ['hrv', 'Heart rate variability', HrvBand], ['fitness', 'Fitness', FitnessTrends]],
  body: [['weight', 'Weight', WeightTrend], ['composition', 'Body composition', CompositionSplit]]
};

export default function ProHealth() {
  const haUrl = useAutoLayoutStore((s) => s.serverUrl);
  const h = useHealthHome();
  const t = h.t;
  const cards: PageCard[] = t
    ? (Object.keys(PARTS) as Tab[]).flatMap((tab) =>
        PARTS[tab].map(([key, name, Part]): PageCard => ({ key, section: tab, name, sizes: ['w'], size: { phone: 'w', wide: 'w' }, full: true, fit: true, render: () => <Part t={t} /> }))
      )
    : [];
  const page = t ? <CustomPage id="health" label="Health" sections={SECTIONS} cards={cards} /> : null;

  return (
    <div className="min-w-0">
      {h.loading ? (
        <PageLoading />
      ) : h.offline ? (
        <Unreachable>{page}</Unreachable>
      ) : h.notSetUp ? (
        <NotSetUp haUrl={haUrl} icon={HeartCheckIcon} title="No health data yet" body="Install the Home Assistant companion app on your iPhone and turn on its Health sensors to see your activity, heart and body here." />
      ) : (
        page
      )}
    </div>
  );
}
