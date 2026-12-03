/**
 * No-key automatic media artwork fallback for players missing `entity_picture`:
 * 1. Direct YouTube thumbnails when `media_content_id` or `media_url` holds a video ID.
 * 2. TVMaze / iTunes Search lookups for movies, TV shows, music, and podcasts (cached).
 * 3. YouTube without a video ID: a YouTube Data API search by title and channel, once the user set a key.
 * 4. The app's own App Store icon from its `app_id` (Apple TV gives Netflix and most video apps nothing else).
 * 5. Clean streaming-app brand artwork when only `app_id` / `app_name` / `source` is known.
 */

const CACHE_KEY = 'had.pro.media.artcache';
const MAX_CACHE = 100;
const TIMEOUT_MS = 5_000;
const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
// An app bundle id (com.netflix.Netflix); LG/Android ids look the same and just find nothing.
const BUNDLE_ID_RE = /^[A-Za-z0-9-]+(\.[A-Za-z0-9_-]+)+$/;

let youtubeApiKey: string | null = null;
/** The user's YouTube Data API key (Media settings); without one, YouTube shows the app icon. */
export function setYouTubeApiKey(key: unknown) {
  youtubeApiKey = str(key);
}

interface BrandSpec {
  id: string;
  label: string;
  sub: string;
  bg1: string;
  bg2: string;
  hue: number;
  match: RegExp;
}

const BRANDS: BrandSpec[] = [
  { id: 'youtube', label: 'YouTube', sub: 'YT', bg1: '#e11d48', bg2: '#7f1d1d', hue: 350, match: /youtube/i },
  { id: 'netflix', label: 'Netflix', sub: 'N', bg1: '#dc2626', bg2: '#450a0a', hue: 0, match: /netflix/i },
  { id: 'prime', label: 'Prime Video', sub: 'PRIME', bg1: '#0284c7', bg2: '#0c4a6e', hue: 200, match: /prime\s*video|amazon\s*(?:video|prime)|com\.amazon\.aiv/i },
  { id: 'appletv', label: 'Apple TV', sub: 'TV', bg1: '#27272a', bg2: '#09090b', hue: 220, match: /\bapple\s*tv\b|com\.apple\.tv/i },
  { id: 'disney', label: 'Disney+', sub: 'D+', bg1: '#1d4ed8', bg2: '#0f172a', hue: 224, match: /disney/i },
  { id: 'spotify', label: 'Spotify', sub: 'SPOTIFY', bg1: '#16a34a', bg2: '#052e16', hue: 142, match: /spotify/i },
  { id: 'applemusic', label: 'Apple Music', sub: 'MUSIC', bg1: '#f43f5e', bg2: '#881337', hue: 348, match: /apple\s*music|com\.apple\.music/i },
  { id: 'plex', label: 'Plex', sub: 'PLEX', bg1: '#d97706', bg2: '#27272a', hue: 38, match: /\bplex\b/i },
  { id: 'jellyfin', label: 'Jellyfin', sub: 'JELLYFIN', bg1: '#7c3aed', bg2: '#1e1b4b', hue: 263, match: /jellyfin/i },
  { id: 'emby', label: 'Emby', sub: 'EMBY', bg1: '#15803d', bg2: '#18181b', hue: 142, match: /\bemby\b/i },
  { id: 'kodi', label: 'Kodi', sub: 'KODI', bg1: '#0ea5e9', bg2: '#0f172a', hue: 199, match: /\bkodi\b/i },
  { id: 'twitch', label: 'Twitch', sub: 'TWITCH', bg1: '#7c3aed', bg2: '#2e1065', hue: 263, match: /twitch/i },
  { id: 'max', label: 'Max', sub: 'MAX', bg1: '#2563eb', bg2: '#172554', hue: 221, match: /\bhbo\b|com\.hbo|com\.wbd|\bmax\b/i },
  { id: 'paramount', label: 'Paramount+', sub: 'P+', bg1: '#1d4ed8', bg2: '#172554', hue: 224, match: /paramount/i },
  { id: 'crunchyroll', label: 'Crunchyroll', sub: 'CR', bg1: '#ea580c', bg2: '#431407', hue: 21, match: /crunchyroll/i },
  { id: 'auvio', label: 'RTBF Auvio', sub: 'AUVIO', bg1: '#db2777', bg2: '#3b0764', hue: 330, match: /rtbf|auvio/i },
  { id: 'rtlplay', label: 'RTL play', sub: 'RTL', bg1: '#e11d48', bg2: '#1e293b', hue: 347, match: /rtl\s*play/i },
  { id: 'shahid', label: 'MBC Shahid', sub: 'SHAHID', bg1: '#0d9488', bg2: '#042f2e', hue: 173, match: /shahid/i },
  { id: 'iptv', label: 'IPTV', sub: 'IPTV', bg1: '#4f46e5', bg2: '#1e1b4b', hue: 243, match: /iptv/i },
];

const brandUrlCache = new Map<string, { src: string; hue: number }>();

function makeBrandSvg(b: BrandSpec): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${b.bg1}"/><stop offset="100%" stop-color="${b.bg2}"/></linearGradient></defs>` +
    `<rect width="320" height="320" fill="url(#g)"/>` +
    `<circle cx="265" cy="55" r="90" fill="rgba(255,255,255,0.08)"/>` +
    `<text x="160" y="168" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="${b.sub.length > 5 ? 36 : 48}" letter-spacing="2" fill="#ffffff">${esc(b.sub)}</text>` +
    `<text x="160" y="206" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="500" font-size="18" fill="rgba(255,255,255,0.78)">${esc(b.label)}</text>` +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function isYouTubeApp(attrs: Record<string, unknown>): boolean {
  const hints = [str(attrs.app_id), str(attrs.app_name), str(attrs.source)].filter(Boolean).join(' ');
  return /youtube/i.test(hints);
}

export function extractYouTubeId(attrs: Record<string, unknown>): string | null {
  const candidates = [str(attrs.media_content_id), str(attrs.media_url)].filter((v): v is string => !!v);
  for (const raw of candidates) {
    if (YT_ID_RE.test(raw) && isYouTubeApp(attrs)) return raw;
    try {
      const u = new URL(raw);
      const host = u.hostname.toLowerCase();
      if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
        const seg = u.pathname.split('/').filter(Boolean)[0];
        if (seg && YT_ID_RE.test(seg)) return seg;
      }
      if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
        const v = u.searchParams.get('v');
        if (v && YT_ID_RE.test(v)) return v;
        const parts = u.pathname.split('/').filter(Boolean);
        if ((parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'embed') && parts[1] && YT_ID_RE.test(parts[1])) {
          return parts[1];
        }
      }
    } catch {
      // Not a URL; check inline query/path pattern if any.
      const m = raw.match(/(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
      if (m) return m[1];
    }
  }
  return null;
}

export function youtubeThumbnailUrl(attrs: Record<string, unknown>): string | null {
  const id = extractYouTubeId(attrs);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

export function appBrandArtwork(attrs: Record<string, unknown>): { src: string; hue: number } | null {
  const candidates = [str(attrs.app_id), str(attrs.app_name), str(attrs.source)].filter((v): v is string => !!v);
  for (const text of candidates) {
    const brand = BRANDS.find((b) => b.match.test(text));
    if (brand) {
      let cached = brandUrlCache.get(brand.id);
      if (!cached) {
        cached = { src: makeBrandSvg(brand), hue: brand.hue };
        brandUrlCache.set(brand.id, cached);
      }
      return cached;
    }
  }
  return null;
}

function hasExplicitPicture(attrs: Record<string, unknown>): boolean {
  return Boolean(str(attrs.entity_picture_local) ?? str(attrs.entity_picture));
}

function querySpec(attrs: Record<string, unknown>): { key: string; kind: 'tv' | 'music' | 'podcast' | 'movie'; title: string; artist: string | null } | null {
  if (hasExplicitPicture(attrs) || youtubeThumbnailUrl(attrs) || isYouTubeApp(attrs)) return null;
  const series = str(attrs.media_series_title);
  const title = str(attrs.media_title);
  const app = str(attrs.app_name)?.toLowerCase();
  const source = str(attrs.source)?.toLowerCase();
  const rawTitle = series ?? title;
  if (!rawTitle) return null;
  const lower = rawTitle.toLowerCase();
  if (lower === app || lower === source) return null;

  const contentType = (str(attrs.media_content_type) ?? '').toLowerCase();
  const artist = str(attrs.media_artist) ?? str(attrs.media_album_artist);
  if (series || contentType === 'tvshow' || contentType === 'episode' || contentType === 'season') {
    return { key: `tv:${lower}`, kind: 'tv', title: rawTitle, artist };
  }
  if (contentType === 'podcast') {
    return { key: `podcast:${lower}:${artist?.toLowerCase() ?? ''}`, kind: 'podcast', title: rawTitle, artist };
  }
  if (contentType === 'music' || contentType === 'track' || contentType === 'album') {
    return { key: `music:${lower}:${artist?.toLowerCase() ?? ''}`, kind: 'music', title: rawTitle, artist };
  }
  return { key: `movie:${lower}`, kind: 'movie', title: rawTitle, artist };
}

export function artworkQueryKey(attrs: Record<string, unknown>): string | null {
  return querySpec(attrs)?.key ?? null;
}

/** Remote lookups for a player, best first; each result is cached under its key. */
function lookupsFor(attrs: Record<string, unknown>): { key: string; run: () => Promise<string | null> }[] {
  if (hasExplicitPicture(attrs) || youtubeThumbnailUrl(attrs)) return [];
  const list: { key: string; run: () => Promise<string | null> }[] = [];
  const title = str(attrs.media_title);
  const apiKey = youtubeApiKey;
  if (isYouTubeApp(attrs)) {
    // NFKC turns lookalike characters back into plain ones ("EV․com" uses U+2024, not a full stop).
    const channel = str(attrs.media_artist)?.normalize('NFKC') ?? null;
    if (title && apiKey) list.push({ key: `yt:${title.toLowerCase()}|${channel?.toLowerCase() ?? ''}`, run: () => fetchYouTube(title, channel, apiKey) });
  } else {
    const spec = querySpec(attrs);
    if (spec) list.push({ key: spec.key, run: () => lookupByTitle(spec) });
  }
  const appId = str(attrs.app_id);
  if (appId && BUNDLE_ID_RE.test(appId)) list.push({ key: `app:${appId}`, run: () => fetchAppIcon(appId) });
  return list;
}

const lookupCache = new Map<string, string | null>();
const pendingLookups = new Map<string, Promise<string | null>>();
const listeners = new Set<() => void>();
let hydrated = false;

function hydrateCache() {
  if (hydrated) return;
  hydrated = true;
  try {
    if (typeof sessionStorage === 'undefined') return;
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof v === 'string' || v === null) lookupCache.set(k, v);
      }
    }
  } catch {
    // Ignore storage errors.
  }
}

function saveCache(key: string, value: string | null) {
  if (lookupCache.size >= MAX_CACHE) {
    const oldest = lookupCache.keys().next().value;
    if (oldest !== undefined) lookupCache.delete(oldest);
  }
  lookupCache.set(key, value);
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(lookupCache)));
  } catch {
    // Ignore storage errors.
  }
}

export function clearArtworkCache() {
  lookupCache.clear();
  pendingLookups.clear();
  hydrated = true;
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(CACHE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function subscribeArtwork(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  listeners.forEach((fn) => fn());
}

export function peekFallbackArtwork(attrs: Record<string, unknown>): { src: string; hue?: number } | null {
  const yt = youtubeThumbnailUrl(attrs);
  if (yt) return { src: yt, hue: 0 };

  hydrateCache();
  for (const { key } of lookupsFor(attrs)) {
    const hit = lookupCache.get(key);
    if (typeof hit === 'string' && hit) return key.startsWith('app:') ? { src: hit, hue: appBrandArtwork(attrs)?.hue } : { src: hit };
  }

  return appBrandArtwork(attrs);
}

function timeoutSignal(): AbortSignal | undefined {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(TIMEOUT_MS);
  }
  return undefined;
}

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 2);
}

function titlesOverlap(query: string, candidate: string | undefined): boolean {
  if (!candidate) return false;
  const qTokens = tokens(query);
  const cSet = new Set(tokens(candidate));
  if (qTokens.length === 0) return candidate.toLowerCase().includes(query.toLowerCase());
  return qTokens.some((t) => cSet.has(t));
}

async function fetchTvMaze(title: string): Promise<string | null> {
  try {
    const res = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(title)}`, { signal: timeoutSignal() });
    if (!res.ok) return null;
    const data = (await res.json()) as { name?: string; image?: { original?: string; medium?: string } | null } | null;
    if (!data || !titlesOverlap(title, data.name)) return null;
    return str(data.image?.original) ?? str(data.image?.medium);
  } catch {
    return null;
  }
}

async function fetchItunes(term: string, queryTitle: string, media: 'movie' | 'tvShow' | 'music' | 'podcast'): Promise<string | null> {
  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=${media}&limit=1`, { signal: timeoutSignal() });
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: { trackName?: string; collectionName?: string; artworkUrl100?: string }[] } | null;
    const item = data?.results?.[0];
    if (!item?.artworkUrl100) return null;
    if (!titlesOverlap(queryTitle, item.trackName) && !titlesOverlap(queryTitle, item.collectionName)) return null;
    return item.artworkUrl100.replace(/100x100bb/i, '600x600bb');
  } catch {
    return null;
  }
}

async function fetchYouTube(title: string, channel: string | null, key: string): Promise<string | null> {
  try {
    const q = channel ? `${title} ${channel}` : title;
    const res = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=1&q=${encodeURIComponent(q)}&key=${encodeURIComponent(key)}`, { signal: timeoutSignal() });
    if (!res.ok) return null;
    const data = (await res.json()) as { items?: { snippet?: { title?: string; thumbnails?: Record<string, { url?: string }> } }[] } | null;
    const snippet = data?.items?.[0]?.snippet;
    if (!snippet || !titlesOverlap(title, snippet.title)) return null;
    const t = snippet.thumbnails ?? {};
    return str(t.maxres?.url) ?? str(t.high?.url) ?? str(t.medium?.url) ?? str(t.default?.url);
  } catch {
    return null;
  }
}

async function fetchAppIcon(bundleId: string): Promise<string | null> {
  // Some apps are only in one country's store (RTBF Auvio): the user's region first, then the US store.
  const region = typeof navigator !== 'undefined' ? navigator.language?.split('-')[1]?.toLowerCase() : undefined;
  for (const country of [...new Set([region, 'us'].filter(Boolean))]) {
    try {
      const res = await fetch(`https://itunes.apple.com/lookup?bundleId=${encodeURIComponent(bundleId)}&country=${country}`, { signal: timeoutSignal() });
      if (!res.ok) continue;
      const data = (await res.json()) as { results?: { artworkUrl512?: string; artworkUrl100?: string }[] } | null;
      const app = data?.results?.[0];
      const url = str(app?.artworkUrl512) ?? str(app?.artworkUrl100);
      if (url) return url;
    } catch {
      // Try the next store.
    }
  }
  return null;
}

function lookupByTitle(spec: NonNullable<ReturnType<typeof querySpec>>): Promise<string | null> {
  const term = spec.artist ? `${spec.title} ${spec.artist}` : spec.title;
  if (spec.kind === 'tv') return fetchTvMaze(spec.title).then((url) => url ?? fetchItunes(spec.title, spec.title, 'tvShow'));
  if (spec.kind === 'podcast') return fetchItunes(term, spec.title, 'podcast');
  if (spec.kind === 'music') return fetchItunes(term, spec.title, 'music');
  return fetchItunes(spec.title, spec.title, 'movie').then((url) => url ?? fetchTvMaze(spec.title));
}

function runLookup(key: string, run: () => Promise<string | null>): Promise<string | null> {
  const existing = pendingLookups.get(key);
  if (existing) return existing;
  const job = run()
    .then((url) => {
      saveCache(key, url);
      if (url) notify();
      return url;
    })
    .finally(() => pendingLookups.delete(key));
  pendingLookups.set(key, job);
  return job;
}

export async function lookupMediaArtwork(attrs: Record<string, unknown>): Promise<string | null> {
  if (typeof fetch !== 'function') return null;
  hydrateCache();
  for (const { key, run } of lookupsFor(attrs)) {
    const url = lookupCache.has(key) ? lookupCache.get(key) ?? null : await runLookup(key, run);
    if (url) return url;
  }
  return null;
}
