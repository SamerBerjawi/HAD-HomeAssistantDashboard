import { useCallback, useEffect, useState } from 'react';
import { cameraStreamManager, type CameraStreamState } from '@/services/cameraStreamManager';

export type CameraStreamStatus = 'idle' | 'connecting' | 'live' | 'unavailable' | 'error';

export interface CameraStreamSource {
  id: string;
  rtspUrl: string;
  liveType?: string;
}

const STATUS: Record<CameraStreamState['status'], CameraStreamStatus> = {
  idle: 'idle',
  connecting: 'connecting',
  streaming: 'live',
  error: 'error'
};

/**
 * A camera's live stream from the shared pool (`cameraStreamManager`): WebRTC via go2rtc with HLS
 * fallback, one connection per camera however many players show it, paused while the page is
 * hidden, reconnecting with backoff. Without go2rtc (development) the status stays 'idle' and the
 * player keeps its snapshot.
 */
export function useWebRtcCamera(source: CameraStreamSource | null, token: string, defaultProtocol: string | undefined, enabled: boolean) {
  const id = source?.id ?? null;
  const rtspUrl = source?.rtspUrl;
  const protocol = source?.liveType || defaultProtocol || 'auto';
  const [state, setState] = useState<CameraStreamState | null>(null);

  useEffect(() => {
    if (!enabled || !id) {
      setState(null);
      return;
    }
    return cameraStreamManager.subscribe(id, { rtspUrl, token, preferProtocol: protocol }, setState);
  }, [id, rtspUrl, token, protocol, enabled]);

  const retry = useCallback(() => {
    if (id) cameraStreamManager.retry(id);
  }, [id]);

  return {
    stream: state?.mediaStream ?? null,
    status: state ? STATUS[state.status] : 'idle',
    retry
  };
}
