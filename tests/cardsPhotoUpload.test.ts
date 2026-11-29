import { describe, expect, it, vi } from 'vitest';
import { uploadPhoto, type Hass } from '../packages/lovelace-cards/pro/runtime';

const hassWith = (response: Response) => ({ states: {}, fetchWithAuth: vi.fn(async () => response) }) as unknown as Hass & { fetchWithAuth: ReturnType<typeof vi.fn> };
const png = () => new File([new Uint8Array([137, 80, 78, 71])], 'room.png', { type: 'image/png' });

describe('card photo upload', () => {
  it('uploads to image_upload and returns the serve URL', async () => {
    const hass = hassWith(new Response(JSON.stringify({ id: 'abc123' }), { status: 200 }));
    await expect(uploadPhoto(hass, png())).resolves.toBe('/api/image/serve/abc123/512x512');
    const [path, init] = hass.fetchWithAuth.mock.calls[0];
    expect(path).toBe('/api/image/upload');
    expect((init.body as FormData).get('file')).toBeInstanceOf(Blob);
  });

  it('accepts a data URL, as the mobility page sends', async () => {
    const hass = hassWith(new Response(JSON.stringify({ id: 'x' }), { status: 200 }));
    await expect(uploadPhoto(hass, 'data:image/jpeg;base64,/9j/')).resolves.toBe('/api/image/serve/x/512x512');
  });

  it('rejects other file types and HA errors', async () => {
    const hass = hassWith(new Response('', { status: 401 }));
    await expect(uploadPhoto(hass, new File(['x'], 'a.gif', { type: 'image/gif' }))).rejects.toThrow('Unsupported photo');
    await expect(uploadPhoto(hass, png())).rejects.toThrow('401');
  });
});
