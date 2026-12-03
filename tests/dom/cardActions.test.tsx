// @vitest-environment jsdom
import './setup';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCardActions, validateActions, type CardActions } from '../../packages/lovelace-cards/pro/actions';
import { stubConfig } from '../../packages/lovelace-cards/pro/stub';

function Card({ actions, onTilePress }: { actions: CardActions; onTilePress: () => void }) {
  const props = useCardActions('light.kitchen', actions);
  return (
    <div data-testid="card" {...props}>
      <div data-testid="tile" onPointerUp={onTilePress} onClick={onTilePress}>
        Kitchen
      </div>
    </div>
  );
}

function setup(actions: CardActions) {
  const tile = vi.fn();
  const fired: string[] = [];
  const view = render(<Card actions={actions} onTilePress={tile} />);
  view.getByTestId('card').addEventListener('hass-action', (e) => fired.push((e as CustomEvent).detail.action));
  const press = (el = view.getByTestId('tile')) => {
    fireEvent.pointerDown(el, { button: 0 });
    fireEvent.pointerUp(el, { button: 0 });
    fireEvent.click(el);
  };
  return { view, tile, fired, press };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('card actions', () => {
  it('leaves the tile alone when no action is set', () => {
    const { tile, fired, press } = setup({});
    press();
    expect(fired).toEqual([]);
    expect(tile).toHaveBeenCalledTimes(2);
  });

  it('a tap action replaces the tile tap', () => {
    const { tile, fired, press } = setup({ tap_action: { action: 'more-info' } });
    press();
    expect(fired).toEqual(['tap']);
    expect(tile).not.toHaveBeenCalled();
  });

  it('a hold fires the hold action and swallows the release; a tap stays the tile’s own', () => {
    vi.useFakeTimers();
    const { view, tile, fired, press } = setup({ hold_action: { action: 'more-info' } });
    const el = view.getByTestId('tile');
    fireEvent.pointerDown(el, { button: 0 });
    act(() => void vi.advanceTimersByTime(600));
    fireEvent.pointerUp(el, { button: 0 });
    fireEvent.click(el);
    expect(fired).toEqual(['hold']);
    expect(tile).not.toHaveBeenCalled();
    press();
    expect(tile).toHaveBeenCalled();
  });

  it('two quick taps fire the double tap only', () => {
    vi.useFakeTimers();
    const { fired, press } = setup({ double_tap_action: { action: 'toggle' } });
    press();
    press();
    act(() => void vi.advanceTimersByTime(300));
    expect(fired).toEqual(['double_tap']);
    press();
    act(() => void vi.advanceTimersByTime(300));
    expect(fired).toEqual(['double_tap', 'tap']);
  });

  it('rejects an action without an action type, like HA’s cards', () => {
    expect(() => validateActions({ tap_action: { action: 'navigate', navigation_path: '/x' } })).not.toThrow();
    expect(() => validateActions({ tap_action: 'toggle' })).toThrow('tap_action needs an action');
    expect(() => validateActions({ hold_action: {} })).toThrow('hold_action needs an action');
  });

  it('starts a new card with a visible entity or the first room', () => {
    const hass = {
      states: {
        'light.hidden': { entity_id: 'light.hidden', state: 'on', attributes: {} },
        'light.kitchen': { entity_id: 'light.kitchen', state: 'on', attributes: {} },
        'binary_sensor.motion': { entity_id: 'binary_sensor.motion', state: 'off', attributes: { device_class: 'motion' } },
        'binary_sensor.door': { entity_id: 'binary_sensor.door', state: 'off', attributes: { device_class: 'door' } }
      },
      entities: { 'light.hidden': { hidden: true } },
      areas: { k: { area_id: 'kitchen', name: 'Kitchen' }, b: { area_id: 'bath', name: 'Bathroom' } }
    } as never;
    expect(stubConfig(hass, 'light-entity', ['light'])).toEqual({ entity: 'light.kitchen' });
    expect(stubConfig(hass, 'opening-entity', ['binary_sensor'])).toEqual({ entity: 'binary_sensor.door' });
    expect(stubConfig(hass, 'room', [])).toEqual({ area: 'bath' });
    expect(stubConfig(hass, 'lighting', [])).toEqual({});
  });
});
