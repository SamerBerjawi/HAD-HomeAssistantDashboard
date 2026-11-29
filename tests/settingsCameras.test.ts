import { describe, expect, it } from 'vitest';
import { maskRtsp } from '@/pro/pages/settings/CamerasTab';

describe('maskRtsp', () => {
  it('hides the user and password of a stream address', () => {
    expect(maskRtsp('rtsp://admin:s3cr@t@192.168.1.50:554/stream1')).toBe('rtsp://•••:•••@192.168.1.50:554/stream1');
  });
  it('leaves an address without credentials alone', () => {
    expect(maskRtsp('rtsp://192.168.1.50:554/stream1')).toBe('rtsp://192.168.1.50:554/stream1');
  });
});
