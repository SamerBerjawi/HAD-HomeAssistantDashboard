/**
 * Media settings (Media page): a YouTube Data API key for YouTube thumbnails on players that send no
 * video link (Apple TV), and TV inputs linked to the player behind them (LG on HDMI 2 = Apple TV).
 * Saved in `preferences` (HAD's config, AHC's per-HA-user data).
 */
import { useState } from 'react';
import { Button, Description, InputGroup, Label, ListBox, Modal, Select, TextField } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Delete02Icon, Key01Icon } from '@hugeicons/core-free-icons';
import { useUserConfig } from '@/contexts/ConfigContext';
import { useAutoLayoutStore } from '@/store/useAutoLayoutStore';
import type { ResolvedEntity } from '@/types';

const NONE: ResolvedEntity[] = [];
const nameOf = (e: ResolvedEntity | undefined, id: string) => e?.name || String(e?.attributes?.friendly_name ?? id);
const inputsOf = (e: ResolvedEntity) => (Array.isArray(e.attributes?.source_list) ? (e.attributes.source_list as unknown[]).filter((s): s is string => typeof s === 'string') : []);
// Only players with an HDMI input: an Apple TV also says it is a TV, but its sources are apps.
const isTv = (e: ResolvedEntity) => inputsOf(e).some((s) => /hdmi/i.test(s));

function Pick({ label, value, options, onChange }: { label: string; value: string; options: { id: string; name: string }[]; onChange: (id: string) => void }) {
  return (
    <Select aria-label={label} selectedKey={value || null} onSelectionChange={(k) => onChange(String(k ?? ''))} placeholder={label} className="min-w-0 flex-1">
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover className="pro">
        <ListBox>
          {options.map((o) => (
            <ListBox.Item key={o.id} id={o.id} textValue={o.name}>
              {o.name}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

function TvLinks({ tv, players, byId }: { tv: ResolvedEntity; players: ResolvedEntity[]; byId: Record<string, ResolvedEntity> }) {
  const { config, updateConfig } = useUserConfig();
  const links = config.preferences?.mediaInputLinks?.[tv.entity_id] ?? {};
  const [input, setInput] = useState('');
  const [player, setPlayer] = useState('');
  const others = players.filter((p) => p.entity_id !== tv.entity_id).map((p) => ({ id: p.entity_id, name: nameOf(p, p.entity_id) }));
  // null removes a key in the config merge (services/configMerge.ts).
  const save = (source: string, target: string | null) => void updateConfig({ preferences: { mediaInputLinks: { [tv.entity_id]: { [source]: target } } } } as never);
  const add = () => {
    if (!input || !player) return;
    save(input, player);
    setInput('');
    setPlayer('');
  };
  return (
    <section aria-label={nameOf(tv, tv.entity_id)} className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold">{nameOf(tv, tv.entity_id)}</h4>
      {Object.entries(links).map(([source, target]) => (
        <div key={source} className="flex items-center gap-2 text-sm">
          <span className="min-w-0 flex-1 truncate">
            {source} shows <strong>{nameOf(byId[target], target)}</strong>
          </span>
          <Button isIconOnly size="sm" variant="ghost" aria-label={`Unlink ${source}`} onPress={() => save(source, null)}>
            <HugeiconsIcon icon={Delete02Icon} size={16} />
          </Button>
        </div>
      ))}
      <div className="flex items-center gap-2">
        <Pick label="Input" value={input} options={inputsOf(tv).filter((s) => !links[s]).map((s) => ({ id: s, name: s }))} onChange={setInput} />
        <Pick label="Player on it" value={player} options={others} onChange={setPlayer} />
        <Button size="sm" variant="secondary" isDisabled={!input || !player} onPress={add}>
          Link
        </Button>
      </div>
    </section>
  );
}

export function MediaSettingsModal({ isOpen, onOpenChange }: { isOpen: boolean; onOpenChange: (open: boolean) => void }) {
  const { config, updateConfig } = useUserConfig();
  const players = useAutoLayoutStore((s) => s.domainGroups['media_player'] ?? NONE);
  const byId = Object.fromEntries(players.map((p) => [p.entity_id, p]));
  const saved = config.preferences?.youtubeApiKey ?? '';
  const [key, setKey] = useState(saved);
  const tvs = players.filter(isTv);
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Container size="md">
        <Modal.Dialog aria-label="Media settings" className="pro">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>Media settings</Modal.Heading>
          </Modal.Header>
          <Modal.Body className="flex max-h-[70vh] flex-col gap-6 overflow-y-auto py-2">
            <TextField name="youtubeApiKey" value={key} onChange={setKey} onBlur={() => key.trim() !== saved && void updateConfig({ preferences: { youtubeApiKey: key.trim() || null } })}>
              <Label>YouTube API key</Label>
              <InputGroup fullWidth variant="secondary">
                <InputGroup.Prefix>
                  <HugeiconsIcon icon={Key01Icon} size={16} />
                </InputGroup.Prefix>
                <InputGroup.Input type="password" placeholder="Optional" spellCheck={false} autoComplete="off" />
              </InputGroup>
              <Description>
                Shows the video&apos;s thumbnail when a player only sends its title, like YouTube on Apple TV. Create a free YouTube Data API v3 key in Google Cloud. The video&apos;s title and channel are sent to Google.
              </Description>
            </TextField>
            <div className="flex flex-col gap-3">
              <div>
                <h3 className="text-sm font-semibold">TV inputs</h3>
                <p className="mt-1 text-xs text-muted">When a TV is on an input that has a player behind it, the TV shows what that player is playing.</p>
              </div>
              {tvs.length === 0 ? <p className="text-sm text-muted">No TVs with inputs found.</p> : tvs.map((tv) => <TvLinks key={tv.entity_id} tv={tv} players={players} byId={byId} />)}
            </div>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
