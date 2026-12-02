// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  appBrandArtwork,
  clearArtworkCache,
  extractYouTubeId,
  lookupMediaArtwork,
  peekFallbackArtwork,
  youtubeThumbnailUrl,
} from '../src/pro/lib/media/artworkFallback';

describe('media artwork fallback', () => {
  beforeEach(() => {
    clearArtworkCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    clearArtworkCache();
  });

  it('extracts YouTube video IDs from URLs and YouTube app IDs', () => {
    expect(extractYouTubeId({ media_content_id: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeId({ media_content_id: 'https://youtu.be/dQw4w9WgXcQ?t=10' })).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeId({ media_url: 'https://youtube.com/shorts/AbCdEf12345' })).toBe('AbCdEf12345');
    expect(extractYouTubeId({ media_content_id: 'https://www.youtube.com/live/XyZ_1234567' })).toBe('XyZ_1234567');
    expect(extractYouTubeId({ app_id: 'com.google.ios.youtube', media_content_id: 'AbCdEf12345' })).toBe('AbCdEf12345');
    // Bare 11-char ID is ignored on non-YouTube apps
    expect(extractYouTubeId({ app_id: 'com.netflix.Netflix', media_content_id: 'AbCdEf12345' })).toBeNull();
    expect(youtubeThumbnailUrl({ media_content_id: 'https://youtu.be/dQw4w9WgXcQ' })).toBe(
      'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg'
    );
  });

  it('returns brand SVG artwork for known streaming apps and null for unknown ones', () => {
    for (const app of ['YouTube', 'Netflix', 'Prime Video', 'Apple TV', 'Disney+', 'Spotify']) {
      const art = appBrandArtwork({ app_name: app });
      expect(art).not.toBeNull();
      expect(art?.src.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    }
    expect(appBrandArtwork({ app_name: 'Some Random App' })).toBeNull();
  });

  it('looks up TV shows via TVMaze and caches the result', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ name: 'Severance', image: { original: 'https://img.tvmaze.com/severance.jpg' } }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const attrs = { app_name: 'Apple TV', media_content_type: 'episode', media_series_title: 'Severance', media_title: 'Good News About Hell' };
    // Before lookup: brand fallback
    expect(peekFallbackArtwork(attrs)?.src).toContain('data:image/svg+xml');

    const url = await lookupMediaArtwork(attrs);
    expect(url).toBe('https://img.tvmaze.com/severance.jpg');
    expect(peekFallbackArtwork(attrs)?.src).toBe('https://img.tvmaze.com/severance.jpg');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Second call uses cache
    const cached = await lookupMediaArtwork(attrs);
    expect(cached).toBe('https://img.tvmaze.com/severance.jpg');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('looks up movies via iTunes Search and upgrades artwork to 600x600bb', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [{ trackName: 'Inception', artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/100x100bb.jpg' }],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const url = await lookupMediaArtwork({ app_name: 'Netflix', media_content_type: 'movie', media_title: 'Inception' });
    expect(url).toBe('https://is1-ssl.mzstatic.com/image/thumb/600x600bb.jpg');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('skips remote lookup for YouTube without video ID and caches negative results', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ results: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    // YouTube without video ID does not hit iTunes/TVMaze
    const ytAttrs = { app_id: 'com.google.ios.youtube', app_name: 'YouTube', media_title: 'XPENG L05 FIRST Drive', media_artist: 'EV.com' };
    expect(await lookupMediaArtwork(ytAttrs)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(peekFallbackArtwork(ytAttrs)?.src).toContain('data:image/svg+xml');

    // Unknown movie caches negative miss after movie + TVMaze fallback attempts
    const missAttrs = { app_name: 'Prime Video', media_content_type: 'movie', media_title: 'Nonexistent Film XYZ' };
    expect(await lookupMediaArtwork(missAttrs)).toBeNull();
    const callsAfterMiss = fetchMock.mock.calls.length;
    expect(callsAfterMiss).toBe(2);
    expect(await lookupMediaArtwork(missAttrs)).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(callsAfterMiss);
  });

  it('prioritizes direct YouTube thumbnail over cached lookup and brand fallback', () => {
    const attrs = { app_id: 'com.google.ios.youtube', app_name: 'YouTube', media_content_id: 'dQw4w9WgXcQ' };
    expect(peekFallbackArtwork(attrs)).toEqual({
      src: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      hue: 0,
    });
  });
});
