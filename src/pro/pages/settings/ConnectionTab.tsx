/**
 * Settings · Connection (docs/pro-ui/DESIGN.md): the Home Assistant HAD talks to and how you're signed in, an optional
 * home-network address (`services/haUrlResolver`, used when it answers, like the Companion app), where HAD keeps its
 * settings, and sign out. Changing the main Home Assistant is a sign-out and a new sign-in, as the server pins it.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { Button, Description, FieldError, Form, InputGroup, Label, TextField } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { CloudIcon, Database01Icon, FloppyDiskIcon, Home01Icon, Key01Icon, Link01Icon, Logout01Icon, ServerStack01Icon, UserIcon } from '@hugeicons/core-free-icons';
import { useShallow } from 'zustand/react/shallow';
import { useAuth } from '@/contexts/AuthContext';
import { useUserConfig } from '@/contexts/ConfigContext';
import { validateHaUrl } from '@/services/haAuth';
import { getConfiguredInternalUrl, getCurrentResolution, isInternalUrlBlockedByMixedContent, onHaRouteChange, refreshHaRoute, setConfiguredInternalUrl, type HaUrlRoute } from '@/services/haUrlResolver';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import { connectionBadge } from '../../lib/connectionBadge';
import { Card, Fact, StatusChip, type Tone } from '../system/systemKit';

const TONE: Record<string, Tone> = { live: 'success', connecting: 'warning', auth_failed: 'danger', offline: 'danger', demo: 'warning' };
const AUTH: Record<string, string> = { oauth: 'Home Assistant sign-in', llat: 'Long-lived token', demo: 'Demo' };
const SYNC: Record<string, string> = { synced: 'Saved on the server', syncing: 'Saving…', offline_fallback: 'Only in this browser for now', error: 'Couldn’t save to the server' };

function HomeNetworkUrl() {
  const [value, setValue] = useState(getConfiguredInternalUrl());
  const [route, setRoute] = useState<HaUrlRoute>(getCurrentResolution().route);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  useEffect(() => onHaRouteChange(setRoute), []);
  const saved = getConfiguredInternalUrl();

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const problem = value.trim() ? validateHaUrl(value) : null;
    if (problem) return setError(problem);
    setError(null);
    setConfiguredInternalUrl(value);
    setChecking(true);
    setRoute(await refreshHaRoute());
    setChecking(false);
  };

  return (
    <Card title="Home network address" icon={Home01Icon} aside={saved ? <StatusChip tone={route === 'internal' ? 'success' : 'warning'}>{checking ? 'Checking…' : route === 'internal' ? 'Using it now' : 'Not reachable here'}</StatusChip> : null}>
      <Form onSubmit={save} className="flex flex-col gap-3">
        <TextField name="internalUrl" type="url" value={value} onChange={(v) => { setValue(v); setError(null); }} isInvalid={!!error}>
          <Label>Local address (optional)</Label>
          <InputGroup fullWidth variant="secondary">
            <InputGroup.Prefix>
              <HugeiconsIcon icon={Link01Icon} size={16} />
            </InputGroup.Prefix>
            <InputGroup.Input placeholder="http://192.168.1.10:8123" inputMode="url" spellCheck={false} />
          </InputGroup>
          {error ? <FieldError>{error}</FieldError> : <Description>When Home Assistant answers here you’re at home, and HAD uses it; away, it uses the main address.</Description>}
        </TextField>
        {value && isInternalUrlBlockedByMixedContent(value) ? <p className="text-[12px] text-[var(--warning)]">HAD is open over HTTPS, so the browser blocks a plain http:// address. Use https://, or open HAD over http at home.</p> : null}
        <Button type="submit" size="sm" variant="primary" className="self-start">
          <HugeiconsIcon icon={FloppyDiskIcon} size={14} />
          {value.trim() || !saved ? 'Save' : 'Remove'}
        </Button>
      </Form>
    </Card>
  );
}

export function ConnectionTab() {
  const { authState, logout } = useAuth();
  const { isLiveMode, connectionStatus, haCoreVersion, serverUrl, authType, count } = useAutoLayoutStore(
    useShallow((s) => ({ isLiveMode: s.isLiveMode, connectionStatus: s.connectionStatus, haCoreVersion: s.haCoreVersion, serverUrl: s.serverUrl, authType: s.authType, count: Object.keys(s.rawStates ?? s.states ?? {}).length }))
  );
  const { driverName, driverType, syncStatus, lastSaved } = useUserConfig();
  const badge = connectionBadge(isLiveMode, connectionStatus, haCoreVersion);
  const user = authState.isDemo ? 'Demo user' : authState.user?.name || 'Home Assistant user';

  return (
    <div className="flex flex-col gap-3">
      <Card title="Home Assistant" icon={ServerStack01Icon} aside={<StatusChip tone={TONE[badge.kind] ?? 'warning'}>{badge.label}</StatusChip>}>
        <div className="grid grid-cols-1 gap-2 @[560px]:grid-cols-2">
          <Fact icon={Link01Icon} label="Address" value={isLiveMode ? serverUrl || '–' : 'Sample home'} sub={haCoreVersion ? `Home Assistant ${haCoreVersion}` : undefined} />
          <Fact icon={UserIcon} label="Signed in as" value={user} sub={authState.isDemo ? 'Demo mode' : authState.user?.isOwner ? 'Owner' : 'User'} />
          <Fact icon={Key01Icon} label="Sign-in" value={AUTH[authType] ?? authType} />
          <Fact icon={Database01Icon} label="Entities" value={count.toLocaleString()} sub="Everything Home Assistant reports" />
        </div>
        <p className="text-[13px] text-muted">To use another Home Assistant, sign out and sign in to it.</p>
        <Button size="sm" variant="danger-soft" className="self-start" onPress={logout}>
          <HugeiconsIcon icon={Logout01Icon} size={14} />
          {authState.isDemo ? 'Leave demo' : 'Sign out'}
        </Button>
      </Card>

      {isLiveMode ? <HomeNetworkUrl /> : null}

      <Card title="Where settings are kept" icon={CloudIcon}>
        <div className="grid grid-cols-1 gap-2 @[560px]:grid-cols-2">
          <Fact icon={Database01Icon} label="Storage" value={driverName} sub={driverType === 'local_storage' ? 'Only in this browser' : (SYNC[syncStatus] ?? syncStatus)} />
          <Fact icon={FloppyDiskIcon} label="Last saved" value={lastSaved ? new Date(lastSaved).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Not yet'} />
        </div>
      </Card>
    </div>
  );
}
