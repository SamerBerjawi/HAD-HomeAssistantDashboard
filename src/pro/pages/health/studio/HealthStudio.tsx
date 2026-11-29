/**
 * Health Studio (docs/pro-ui/HEALTH.md). Dev only: /?studio=health. Owner, 2026-11-29: design the Health page
 * together, section by section: three or four concepts each at phone, tablet and desktop widths, light and dark,
 * on samples. Picks and notes stay in this browser and are copied for the chat. Same layout as the System studio.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Chip, TextArea, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { ComputerIcon, Copy01Icon, FavouriteIcon, Moon02Icon, PaintBoardIcon, SmartPhone01Icon, StarIcon, Sun01Icon, Tablet01Icon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import { StudioNavBar } from '../../../studio/StudioNavBar';
import { healthSamples } from './healthSamples';
import { HEALTH_BATCHES, HEALTH_PARTS, type ConceptId, type Part } from './healthCatalog';

const TAB_KEY = 'had.pro.healthStudio.tab';
const PICKS_KEY = 'had.pro.healthStudio.picks';
type Theme = 'light' | 'dark' | 'both';
type Width = 'phone' | 'tablet' | 'desktop';
const WIDTH: Record<Width, number> = { phone: 375, tablet: 820, desktop: 1280 };
interface Pick {
  concept: ConceptId | 'mix' | 'none';
  notes: string;
}

function readPicks(): Record<string, Pick> {
  try {
    const p: unknown = JSON.parse(localStorage.getItem(PICKS_KEY) ?? '{}');
    return p && typeof p === 'object' ? (p as Record<string, Pick>) : {};
  } catch {
    return {};
  }
}

function usePick(part: Part) {
  const [pick, set] = useState<Pick>(() => readPicks()[part.id] ?? { concept: 'none', notes: '' });
  const [copied, setCopied] = useState(false);
  const setPick = useCallback(
    (next: Pick) => {
      set(next);
      setCopied(false);
      try {
        localStorage.setItem(PICKS_KEY, JSON.stringify({ ...readPicks(), [part.id]: next }));
      } catch {
        /* works for this visit */
      }
    },
    [part.id]
  );
  const copy = useCallback(async () => {
    const all = readPicks();
    const lines = HEALTH_PARTS.filter((p) => p.batch === part.batch && all[p.id] && all[p.id].concept !== 'none').map((p) => {
      const k = all[p.id];
      const name = p.concepts.find((c) => c.id === k.concept)?.name;
      return `${p.title}: ${k.concept === 'mix' ? 'a mix' : `${k.concept} · ${name}`}${k.notes.trim() ? ` (${k.notes.trim()})` : ''}`;
    });
    try {
      await navigator.clipboard.writeText(`Health studio, batch ${part.batch}. ${lines.join('. ')}.`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }, [part.batch]);
  return { pick, setPick, copy, copied };
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; text: string; icon?: IconSvgElement }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted">{label}</span>
      <ToggleButtonGroup
        aria-label={label}
        size="sm"
        selectionMode="single"
        disallowEmptySelection
        className="flex-wrap"
        selectedKeys={new Set([value])}
        onSelectionChange={(keys) => {
          const hit = options.find((o) => o.id === [...keys][0]);
          if (hit) onChange(hit.id);
        }}
      >
        {options.map((o) => (
          <ToggleButton key={o.id} id={o.id} className="gap-1.5 text-xs">
            {o.icon ? <HugeiconsIcon icon={o.icon} size={14} /> : null}
            {o.text}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}

function Stage({ dark, width, children }: { dark: boolean; width: number; children: React.ReactNode }) {
  return (
    <div className={cn('shrink-0', dark && 'dark')}>
      <div className="pro @container rounded-2xl bg-[var(--background)] p-4 text-foreground" data-page="health" style={{ width }}>
        {children}
      </div>
    </div>
  );
}

function PartSection({ part }: { part: Part }) {
  const states = useMemo(() => healthSamples(), []);
  const [stateId, setStateId] = useState(states[0].id);
  const [theme, setTheme] = useState<Theme>('dark');
  const [width, setWidth] = useState<Width>('desktop');
  const { pick, setPick, copy, copied } = usePick(part);
  const cur = states.find((s) => s.id === stateId) ?? states[0];
  const themes = theme === 'both' ? [false, true] : [theme === 'dark'];

  return (
    <section aria-labelledby={`health-${part.id}`} className="pro-surface flex flex-col gap-5 p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`health-${part.id}`} className="text-xl font-semibold">
            {part.title}
          </h2>
          <p className="mt-1 max-w-3xl text-sm text-muted">Every concept shows: {part.reads}.</p>
        </div>
        <Chip size="sm" variant="soft" color="accent">
          <HugeiconsIcon icon={FavouriteIcon} size={12} />
          <Chip.Label>{part.chosen ? `Chosen · ${part.chosen}` : `Batch ${part.batch} · in review`}</Chip.Label>
        </Chip>
      </header>

      <div className="flex flex-wrap gap-4">
        <Segmented label="State" value={stateId} onChange={setStateId} options={states.map((s) => ({ id: s.id, text: s.label }))} />
        <Segmented
          label="Theme"
          value={theme}
          onChange={setTheme}
          options={[
            { id: 'light', text: 'Light', icon: Sun01Icon },
            { id: 'dark', text: 'Dark', icon: Moon02Icon },
            { id: 'both', text: 'Both', icon: PaintBoardIcon }
          ]}
        />
        <Segmented
          label="Width"
          value={width}
          onChange={setWidth}
          options={[
            { id: 'phone', text: 'Phone 375', icon: SmartPhone01Icon },
            { id: 'tablet', text: 'Tablet 820', icon: Tablet01Icon },
            { id: 'desktop', text: 'Desktop 1280', icon: ComputerIcon }
          ]}
        />
      </div>

      {part.concepts.map((c) => (
        <article key={c.id} className={cn('flex min-w-0 flex-col gap-3 rounded-2xl p-4', (part.chosen ?? pick.concept) === c.id ? 'bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]' : 'bg-default/40')}>
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold">
              {c.id} · {c.name}
            </h3>
            {!part.chosen && part.recommended === c.id ? (
              <Chip size="sm" variant="soft" color="accent">
                <HugeiconsIcon icon={StarIcon} size={12} />
                <Chip.Label>Recommended</Chip.Label>
              </Chip>
            ) : null}
          </header>
          <div className="grid gap-3 text-sm lg:grid-cols-[1.2fr_1fr_1fr]">
            <p>{c.idea}</p>
            <div>
              <p className="mb-1 text-xs font-semibold text-success">Strengths</p>
              <ul className="flex list-disc flex-col gap-0.5 pl-4 text-xs">
                {c.strengths.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold text-warning">Trade-offs</p>
              <ul className="flex list-disc flex-col gap-0.5 pl-4 text-xs">
                {c.tradeoffs.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {themes.map((dark) => (
              <Stage key={String(dark)} dark={dark} width={WIDTH[width]}>
                <c.Component key={stateId} t={cur.t} />
              </Stage>
            ))}
          </div>
        </article>
      ))}

      <div className="flex flex-col gap-3 rounded-2xl bg-default/40 p-4">
        <p className="text-sm">
          <span className="font-semibold">Recommendation: {part.recommended}.</span> {part.why}
        </p>
        <Segmented<ConceptId | 'mix' | 'none'>
          label="Your choice"
          value={pick.concept}
          onChange={(concept) => setPick({ ...pick, concept })}
          options={[{ id: 'none', text: 'Not yet' }, ...part.concepts.map((c) => ({ id: c.id, text: `${c.id} · ${c.name}` })), { id: 'mix', text: 'Mix' }]}
        />
        <TextArea aria-label={`Notes for ${part.title}`} placeholder="Notes: what to keep, change or combine" value={pick.notes} onChange={(ev) => setPick({ ...pick, notes: ev.target.value })} rows={2} />
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="primary" isDisabled={pick.concept === 'none'} onPress={() => void copy()}>
            <HugeiconsIcon icon={Copy01Icon} size={14} />
            {copied ? 'Copied' : `Copy batch ${part.batch} picks`}
          </Button>
          <span className="text-xs text-muted">Copies every part of this batch you picked. Paste it in the chat.</span>
        </div>
      </div>
    </section>
  );
}

function PlanSection() {
  return (
    <section className="pro-surface flex flex-col gap-5 p-5">
      <div>
        <h2 className="text-xl font-semibold">The plan</h2>
        <p className="mt-1 max-w-3xl text-sm">
          A Health page on your iPhone’s Home Assistant sensors: a Today summary (activity, HAD’s own scores, vitals), then Activity, Heart and Body tabs with day / week / month / year charts. Each section gets three or four concepts at phone, tablet and
          desktop widths, light and dark, on samples: an ordinary evening, a big day, and an iPhone with no Apple Watch. The live page will read only real data.
        </p>
        <p className="mt-2 text-sm text-muted">The iPhone reports no sleep, blood oxygen or workouts, so the page has none; the scores come from heart rate variability, resting heart rate, breathing and energy.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {HEALTH_BATCHES.map((b) => (
          <article key={b.id} className={cn('flex flex-col gap-3 rounded-2xl p-4', b.status === 'review' ? 'bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]' : 'bg-default/40')}>
            <header className="flex items-center justify-between gap-2">
              <h3 className="font-semibold">
                Batch {b.id} · {b.title}
              </h3>
              <Chip size="sm" variant="soft" color={b.status === 'review' ? 'accent' : 'default'}>
                <Chip.Label>{b.status === 'review' ? 'In review' : b.status === 'next' ? 'Next' : b.status === 'chosen' ? 'Chosen' : 'Later'}</Chip.Label>
              </Chip>
            </header>
            <ul className="flex flex-col gap-2 text-sm">
              {b.parts.map((t) => (
                <li key={t.name}>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-xs text-muted">{t.note}</p>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

type Tab = 'plan' | Part['id'];
function readTab(): Tab {
  try {
    const v = localStorage.getItem(TAB_KEY);
    if (v === 'plan' || HEALTH_PARTS.some((p) => p.id === v)) return v as Tab;
  } catch {
    /* storage blocked */
  }
  return 'plan';
}

export default function HealthStudio() {
  const [tab, setTab] = useState<Tab>(readTab);
  const choose = (t: Tab) => {
    setTab(t);
    try {
      localStorage.setItem(TAB_KEY, t);
    } catch {
      /* not remembered */
    }
  };
  // As the other studios: the chrome stays light; each preview owns its theme.
  useEffect(() => {
    const root = document.documentElement;
    const hadDark = root.classList.contains('dark');
    root.classList.remove('dark');
    return () => {
      if (hadDark) root.classList.add('dark');
    };
  }, []);
  const part = HEALTH_PARTS.find((p) => p.id === tab);
  return (
    <div className="pro h-dvh overflow-y-auto overscroll-contain bg-[var(--background)] text-foreground" data-page="health">
      <main className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-6">
        <StudioNavBar current="health" />
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold">
              <HugeiconsIcon icon={FavouriteIcon} size={24} className="text-[var(--accent)]" />
              Health Studio
            </h1>
            <p className="text-sm text-muted">The Health page, section by section. Dev only; nothing live changes.</p>
          </div>
          <Segmented<Tab> label="Section" value={tab} onChange={choose} options={[{ id: 'plan', text: 'Plan' }, ...HEALTH_PARTS.map((p) => ({ id: p.id as Tab, text: `${p.batch} · ${p.title}` }))]} />
        </header>
        {tab === 'plan' ? <PlanSection /> : part ? <PartSection key={part.id} part={part} /> : null}
      </main>
    </div>
  );
}
