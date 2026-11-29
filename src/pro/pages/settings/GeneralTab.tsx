/**
 * Settings · General (docs/pro-ui/DESIGN.md): light, dark or the system's appearance, and which pages the menu shows.
 * Theme is `config.theme.mode` (read by `useAppTheme` in ProApp); hidden pages are `config.navigation.hiddenPages`,
 * shared with the classic UI. Overview and Settings can't be hidden.
 */
import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ComputerIcon, Menu01Icon, Moon02Icon, PaintBoardIcon, Sun03Icon } from '@hugeicons/core-free-icons';
import { useUserConfig } from '@/contexts/ConfigContext';
import { PRO_NAV_GROUPS } from '../../components/proNav';
import { Card, ToggleRow } from '../system/systemKit';

type Mode = 'auto' | 'light' | 'dark';
const MODES = [
  { id: 'auto', label: 'System', icon: ComputerIcon },
  { id: 'light', label: 'Light', icon: Sun03Icon },
  { id: 'dark', label: 'Dark', icon: Moon02Icon }
] as const;
const LOCKED = new Set(['overview', 'settings']);

export function GeneralTab() {
  const { config, updateConfig, flushPendingSave } = useUserConfig();
  const mode: Mode = config.theme?.mode ?? config.theme?.themeMode ?? ((localStorage.getItem('theme_mode') as Mode | null) || 'auto');
  const setMode = (m: Mode) => {
    localStorage.setItem('theme_mode', m);
    void updateConfig((prev) => ({ ...prev, theme: { ...prev.theme, mode: m, themeMode: m } }));
  };

  const hidden = new Set(config.navigation?.hiddenPages ?? []);
  const setShown = (id: string, on: boolean) => {
    void updateConfig((prev) => {
      const next = new Set(prev.navigation?.hiddenPages ?? []);
      if (on) next.delete(id);
      else next.add(id);
      return { ...prev, navigation: { ...prev.navigation, hiddenPages: [...next] } };
    }).then(() => flushPendingSave());
  };

  return (
    <div className="flex flex-col gap-3">
      <Card title="Appearance" icon={PaintBoardIcon}>
        <p className="text-[13px] text-muted">System follows this device’s light and dark setting.</p>
        <ToggleButtonGroup aria-label="Appearance" size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([mode])} onSelectionChange={(k) => { const v = [...k][0] as Mode | undefined; if (v) setMode(v); }}>
          {MODES.map((m) => (
            <ToggleButton key={m.id} id={m.id} className="gap-1.5 px-3">
              <HugeiconsIcon icon={m.icon} size={14} />
              {m.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Card>

      <Card title="Pages in the menu" icon={Menu01Icon} aside={<span className="text-[12px] text-muted">{hidden.size ? `${hidden.size} hidden` : 'All shown'}</span>}>
        <p className="text-[13px] text-muted">A hidden page leaves the menu for everyone; nothing on it is deleted. Overview and Settings always stay.</p>
        <div className="grid gap-x-6 @[700px]:grid-cols-2">
          {PRO_NAV_GROUPS.flatMap((g) => g.items).map((p) => (
            <ToggleRow key={p.id} icon={p.icon} label={p.label} sub={LOCKED.has(p.id) ? 'Always shown' : undefined} on={LOCKED.has(p.id) || !hidden.has(p.id)} disabled={LOCKED.has(p.id)} onChange={(on) => setShown(p.id, on)} />
          ))}
        </div>
      </Card>
    </div>
  );
}
