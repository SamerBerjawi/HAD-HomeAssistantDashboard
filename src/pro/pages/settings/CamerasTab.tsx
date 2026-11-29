/**
 * Settings · Cameras (docs/pro-ui/DESIGN.md): the RTSP streams HAD plays through go2rtc (`config.cameras.sources`,
 * shared with the classic UI and read by the Security page). Each stream can be tied to a Home Assistant camera, and
 * plays as WebRTC, HLS or whichever works (Auto). Credentials in a stream address are hidden in the list.
 */
import { useEffect, useState } from 'react';
import { Button, Description, FieldError, InputGroup, Label, ListBox, Select, TextField, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, Camera01Icon, Cancel01Icon, Delete02Icon, FloppyDiskIcon, Link01Icon, PencilEdit01Icon, RefreshIcon, Video01Icon } from '@hugeicons/core-free-icons';
import { useUserConfig } from '@/contexts/ConfigContext';
import { fetchWithTimeout } from '@/lib/fetchWithTimeout';
import { getAuthHeadersAsync } from '@/services/configStorageService';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import type { CameraSourceConfig, UserDashboardConfig } from '@/types/userConfig';
import { Card, StatusChip } from '../system/systemKit';

type Live = NonNullable<CameraSourceConfig['liveType']>;
const LIVE: { id: Live; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'webrtc', label: 'WebRTC' },
  { id: 'hls', label: 'HLS' }
];
const NONE = '__none';
export const maskRtsp = (url: string) => url.replace(/:\/\/[^/]*@/, '://•••:•••@');
interface Draft {
  id: string | null;
  entity: string;
  name: string;
  url: string;
  live: Live;
}
const BLANK: Draft = { id: null, entity: '', name: '', url: '', live: 'auto' };

function useGo2rtc() {
  const [state, setState] = useState<'checking' | 'online' | 'offline' | 'disabled'>('checking');
  const check = async () => {
    setState('checking');
    try {
      const res = await fetch('/api/cameras/status', { headers: await getAuthHeadersAsync(), signal: AbortSignal.timeout(8000) });
      const data = res.ok ? ((await res.json()) as { go2rtcOnline?: boolean; devDisabled?: boolean }) : null;
      setState(data?.devDisabled ? 'disabled' : data?.go2rtcOnline ? 'online' : 'offline');
    } catch {
      setState('offline');
    }
  };
  useEffect(() => void check(), []);
  return { state, check };
}

export function CamerasTab() {
  const { config, updateConfig } = useUserConfig();
  const states = useAutoLayoutStore((s) => s.rawStates ?? s.states);
  const haCams = Object.values(states ?? {}).filter((e) => e.entity_id.startsWith('camera.'));
  const all = config.cameras?.sources ?? {};
  const sources = Object.values(all).filter((s): s is CameraSourceConfig => !!s);
  const go2rtc = useGo2rtc();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const nameOf = (id: string) => (states?.[id]?.attributes?.friendly_name as string | undefined) || id;

  const edit = (s: CameraSourceConfig) => setDraft({ id: s.id, entity: s.haEntityId && states?.[s.haEntityId] ? s.haEntityId : '', name: s.name ?? '', url: s.rtspUrl ?? '', live: s.liveType ?? 'auto' });
  const pickEntity = (id: string) =>
    setDraft((d) => (d ? { ...d, entity: id, name: d.name || (id ? nameOf(id) : ''), url: d.url || ((states?.[id]?.attributes?.stream_source as string | undefined) ?? '') } : d));

  const save = () => {
    if (!draft) return;
    const url = draft.url.trim();
    if (!/^rtsps?:\/\//i.test(url)) return setError('Enter a stream address that starts with rtsp:// or rtsps://.');
    const id = draft.id ?? (draft.entity || `camera.stream_${Date.now()}`);
    const src: CameraSourceConfig = { id, name: draft.name.trim() || nameOf(id), rtspUrl: url, haEntityId: draft.entity || id, liveType: draft.live };
    // `sources` is replaced whole by the config merge (services/configMerge.ts), so write the full map.
    void updateConfig({ cameras: { sources: { ...all, [id]: src } } } as Partial<UserDashboardConfig>);
    setDraft(null);
    setError(null);
  };
  const remove = async (id: string) => {
    const { [id]: _gone, ...rest } = all;
    void updateConfig({ cameras: { sources: rest } } as Partial<UserDashboardConfig>);
    if (draft?.id === id) setDraft(null);
    try {
      await fetchWithTimeout(`/api/cameras/${encodeURIComponent(id)}`, { method: 'DELETE', headers: await getAuthHeadersAsync() });
    } catch (err) {
      console.warn('[Settings] Could not tell the server the camera was removed:', err);
    }
  };

  const chip = { checking: <StatusChip tone="warning">Checking…</StatusChip>, online: <StatusChip tone="success">go2rtc running</StatusChip>, offline: <StatusChip tone="danger">go2rtc not reachable</StatusChip>, disabled: <StatusChip tone="warning">Off in development</StatusChip> }[go2rtc.state];

  return (
    <div className="flex flex-col gap-3">
      <Card
        title="Camera streams"
        icon={Video01Icon}
        aside={
          <>
            {chip}
            <Button size="sm" variant="tertiary" isIconOnly aria-label="Check go2rtc again" onPress={() => void go2rtc.check()}>
              <HugeiconsIcon icon={RefreshIcon} size={14} />
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-muted">HAD plays cameras live from their RTSP stream through go2rtc. Only cameras with a stream here show on the Security page.</p>
        {sources.length ? (
          <ul className="flex flex-col divide-y divide-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
            {sources.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5">
                <span className="pro-soft grid size-9 shrink-0 place-items-center rounded-full">
                  <HugeiconsIcon icon={Camera01Icon} size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{s.name || s.id}</span>
                  <span className="block truncate font-mono text-[12px] text-muted">{s.rtspUrl ? maskRtsp(s.rtspUrl) : 'No stream address'}</span>
                </span>
                <span className="hidden text-[12px] text-muted @[560px]:inline">{LIVE.find((l) => l.id === (s.liveType ?? 'auto'))?.label}</span>
                <Button size="sm" variant="tertiary" isIconOnly aria-label={`Edit ${s.name || s.id}`} onPress={() => edit(s)}>
                  <HugeiconsIcon icon={PencilEdit01Icon} size={14} />
                </Button>
                <Button size="sm" variant="tertiary" isIconOnly aria-label={`Remove ${s.name || s.id}`} onPress={() => void remove(s.id)}>
                  <HugeiconsIcon icon={Delete02Icon} size={14} />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="pro-soft flex items-center gap-2 rounded-2xl px-3.5 py-3 text-[13px] text-muted">
            <HugeiconsIcon icon={Camera01Icon} size={15} />
            No streams yet.
          </p>
        )}
        {!draft ? (
          <Button size="sm" variant="primary" className="self-start" onPress={() => setDraft(BLANK)}>
            <HugeiconsIcon icon={Add01Icon} size={14} />
            Add a stream
          </Button>
        ) : null}
      </Card>

      {draft ? (
        <Card title={draft.id ? 'Edit stream' : 'New stream'} icon={draft.id ? PencilEdit01Icon : Add01Icon}>
          {haCams.length ? (
            <Select aria-label="Home Assistant camera" selectedKey={draft.entity || NONE} onSelectionChange={(k) => pickEntity(k === NONE ? '' : String(k ?? ''))} className="max-w-full">
              <Label>Home Assistant camera</Label>
              <Select.Trigger>
                <HugeiconsIcon icon={Camera01Icon} size={15} className="shrink-0 text-muted" />
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover className="pro" data-page="settings">
                <ListBox>
                  <ListBox.Item id={NONE} textValue="None">
                    None, a stream on its own
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                  {haCams.map((c) => (
                    <ListBox.Item key={c.entity_id} id={c.entity_id} textValue={nameOf(c.entity_id)}>
                      {nameOf(c.entity_id)}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
          ) : null}
          <TextField name="cameraName" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })}>
            <Label>Name</Label>
            <InputGroup fullWidth variant="secondary">
              <InputGroup.Prefix>
                <HugeiconsIcon icon={Video01Icon} size={16} />
              </InputGroup.Prefix>
              <InputGroup.Input placeholder="Front door" />
            </InputGroup>
          </TextField>
          <TextField name="rtspUrl" value={draft.url} onChange={(v) => { setDraft({ ...draft, url: v }); setError(null); }} isInvalid={!!error}>
            <Label>Stream address</Label>
            <InputGroup fullWidth variant="secondary">
              <InputGroup.Prefix>
                <HugeiconsIcon icon={Link01Icon} size={16} />
              </InputGroup.Prefix>
              <InputGroup.Input placeholder="rtsp://user:password@192.168.1.50:554/stream1" spellCheck={false} autoComplete="off" />
            </InputGroup>
            {error ? <FieldError>{error}</FieldError> : <Description>Saved with HAD’s settings on the server; the list hides the password.</Description>}
          </TextField>
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-muted">Play as</span>
            <ToggleButtonGroup aria-label="Play as" size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([draft.live])} onSelectionChange={(k) => { const v = [...k][0] as Live | undefined; if (v) setDraft({ ...draft, live: v }); }}>
              {LIVE.map((l) => (
                <ToggleButton key={l.id} id={l.id} className="gap-1.5 px-3">
                  <HugeiconsIcon icon={Video01Icon} size={14} />
                  {l.label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="primary" onPress={save}>
              <HugeiconsIcon icon={FloppyDiskIcon} size={14} />
              Save
            </Button>
            <Button size="sm" variant="ghost" onPress={() => { setDraft(null); setError(null); }}>
              <HugeiconsIcon icon={Cancel01Icon} size={14} />
              Cancel
            </Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
