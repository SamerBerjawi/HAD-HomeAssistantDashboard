/**
 * TV inputs linked to the player behind them (Media settings): when the LG is on "HDMI 2" and that
 * input is the Apple TV, the TV shows the Apple TV's now playing instead of its own input icon.
 * Display only: the TV keeps its own controls.
 */
export type MediaInputLinks = Record<string, Record<string, string>>;

type Player = { entity_id: string; state: string; attributes: Record<string, unknown> };

const ACTIVE = new Set(['playing', 'paused', 'buffering']);
// The TV's own picture is the input's icon; its app id is the input (com.webos.app.hdmi2).
const TV_ONLY = ['entity_picture', 'entity_picture_local', 'app_id', 'app_name', 'media_content_type'];
const NOW_PLAYING = [
  'media_title', 'media_artist', 'media_album_name', 'media_album_artist', 'media_series_title', 'media_season', 'media_episode',
  'media_channel', 'media_content_id', 'media_content_type', 'media_duration', 'media_position', 'media_position_updated_at',
  'entity_picture', 'entity_picture_local', 'app_id', 'app_name'
];

/** The players with each linked TV showing what its current input plays; the same list when nothing is linked. */
export function withLinkedInputs<T extends Player>(list: readonly T[], byId: (id: string) => T | undefined, links: MediaInputLinks | null | undefined): readonly T[] {
  if (!links || Object.keys(links).length === 0) return list;
  let changed = false;
  const out = list.map((tv) => {
    const source = typeof tv.attributes?.source === 'string' ? tv.attributes.source : null;
    const playerId = source ? links[tv.entity_id]?.[source] : undefined;
    const player = playerId && playerId !== tv.entity_id ? byId(playerId) : undefined;
    if (!player || !ACTIVE.has(player.state) || tv.state === 'off' || tv.state === 'unavailable') return tv;
    changed = true;
    const attributes = { ...tv.attributes };
    for (const key of TV_ONLY) delete attributes[key];
    for (const key of NOW_PLAYING) if (player.attributes?.[key] !== undefined) attributes[key] = player.attributes[key];
    return { ...tv, state: player.state, attributes };
  });
  return changed ? out : list;
}
