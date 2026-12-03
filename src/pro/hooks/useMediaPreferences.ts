import { useUserConfig } from '@/contexts/ConfigContext';
import { setYouTubeApiKey } from '../lib/media/artworkFallback';
import type { MediaInputLinks } from '../lib/media/inputLinks';

/** Media settings: hands the YouTube key to the artwork lookups and returns the TV input links. */
export function useMediaPreferences(): MediaInputLinks | undefined {
  const { config } = useUserConfig();
  setYouTubeApiKey(config.preferences?.youtubeApiKey);
  return config.preferences?.mediaInputLinks;
}
