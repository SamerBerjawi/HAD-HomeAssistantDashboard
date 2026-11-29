/**
 * Pro Health page (docs/pro-ui/HEALTH.md): the studio's chosen parts on the iPhone's companion-app data, as a Kokonut
 * SmoothTab of Today, Activity, Heart and Body. Loading, not set up and "HA unreachable" page states, as the System page's.
 */
import { useState, type ReactNode } from 'react';
import { BodyWeightIcon, Calendar03Icon, HeartCheckIcon, WalkingIcon } from '@hugeicons/core-free-icons';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { useHealthHome } from '../hooks/useHealthHome';
import type { HealthToday } from '../lib/health/model';
import { SmoothTab } from '../ui/kokonutui/SmoothTab';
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
const TABS: { id: Tab; title: string; icon: typeof HeartCheckIcon }[] = [
  { id: 'today', title: 'Today', icon: Calendar03Icon },
  { id: 'activity', title: 'Activity', icon: WalkingIcon },
  { id: 'heart', title: 'Heart', icon: HeartCheckIcon },
  { id: 'body', title: 'Body', icon: BodyWeightIcon }
];
const PARTS: Record<Tab, ((p: { t: HealthToday }) => ReactNode)[]> = {
  today: [TodayClock, ScoreContributors, VitalsTiles],
  activity: [MotionLanes, TrendTrio, EnergyRingCalendar],
  heart: [HeartDay, HrvBand, FitnessTrends],
  body: [WeightTrend, CompositionSplit]
};
const TAB_KEY = 'had.pro.health.tab';

export default function ProHealth() {
  const haUrl = useAutoLayoutStore((s) => s.serverUrl);
  const h = useHealthHome();
  const [tab, setTab] = useState<Tab>(() => {
    const saved = localStorage.getItem(TAB_KEY) as Tab | null;
    return saved && saved in PARTS ? saved : 'today';
  });
  const pick = (id: string) => {
    setTab(id as Tab);
    localStorage.setItem(TAB_KEY, id);
  };

  const page = h.t ? (
    <div className="@container flex flex-col gap-6">
      <SmoothTab items={TABS} value={tab} onChange={pick} label="Health sections" mobileIconOnlyInactive className="min-w-0 self-start" />
      <div className="flex flex-col gap-3">
        {PARTS[tab].map((Part, i) => (
          <Part key={`${tab}${i}`} t={h.t as HealthToday} />
        ))}
      </div>
    </div>
  ) : null;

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
