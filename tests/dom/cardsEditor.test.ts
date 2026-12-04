// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { streams, widgetEditor } from '../../packages/lovelace-cards/widget-editor';

const edit = (editor: HTMLElement, value: Record<string, unknown>) => {
  let saved: Record<string, unknown> | undefined;
  editor.addEventListener('config-changed', (e) => { saved = (e as CustomEvent).detail.config; });
  editor.shadowRoot!.querySelector('ha-form')!.dispatchEvent(new CustomEvent('value-changed', { detail: { value } }));
  return saved!;
};

describe('At Home card editors', () => {
  it('sets each camera’s WebRTC url and keeps its other options', () => {
    const current = { 'camera.a': { url: 'old', muted: false }, 'camera.b': { url: 'b' }, 'camera.c': { url: 'c' } };
    expect(streams(current, ['camera.a', 'camera.b'], { 'stream:camera.a': ' porch ', 'stream:camera.b': '' })).toEqual({ 'camera.a': { url: 'porch', muted: false }, 'camera.c': { url: 'c' } });
    expect(streams(undefined, ['camera.a'], {})).toBeUndefined();
  });

  it('saves Open rooms only when it isn’t the pop-up default', () => {
    const editor = widgetEditor('Areas', ['area'], 'areas') as HTMLElement & { setConfig: (c: object) => void };
    editor.setConfig({ type: 'custom:at-home-areas-card' });
    expect(edit(editor, { room_navigation: 'subview' }).room_navigation).toBe('subview');
    expect(edit(editor, { room_navigation: 'dialog' }).room_navigation).toBeUndefined();
  });
});
