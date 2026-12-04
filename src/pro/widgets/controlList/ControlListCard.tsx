import { useState } from 'react';
import { Button, ListBox, Select, Slider, Switch } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { CursorPointer01Icon, PlayIcon, SlidersHorizontalIcon } from '@hugeicons/core-free-icons';
import { useServiceCall } from '../shared/useServiceCall';
import { ListCard } from '../shared/ListCard';
import type { DesignedWidgetProps } from '../shared/WidgetSurface';
import { controlCall, type ControlListModel, type ControlRow } from './model';

function Row({ row, send }: { row: ControlRow; send: (row: ControlRow, value?: boolean | number | string) => void }) {
  const [drag, setDrag] = useState<number | null>(null);
  const name = <span className="min-w-0 flex-1 truncate text-sm">{row.name}</span>;
  if (row.kind === 'switch')
    return (
      <Switch aria-label={row.name} isSelected={row.on} isDisabled={row.disabled} onChange={(on: boolean) => send(row, on)} className="w-full">
        <Switch.Content className="flex min-h-11 w-full flex-row items-center gap-3 px-1">
          {name}
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
        </Switch.Content>
      </Switch>
    );
  if (row.kind === 'slider')
    return (
      <div className="flex flex-col gap-1 px-1 py-1.5">
        <div className="flex items-center gap-3">
          {name}
          <span className="text-sm font-semibold tabular-nums">{drag ?? row.label}</span>
        </div>
        <Slider
          aria-label={row.name}
          minValue={row.min}
          maxValue={row.max}
          step={row.step}
          value={drag ?? row.value}
          isDisabled={row.disabled}
          onChange={(x) => setDrag(Array.isArray(x) ? x[0] : x)}
          onChangeEnd={(x) => {
            setDrag(null);
            send(row, Array.isArray(x) ? x[0] : x);
          }}
        >
          <Slider.Track>
            <Slider.Fill />
            <Slider.Thumb />
          </Slider.Track>
        </Slider>
      </div>
    );
  if (row.kind === 'select')
    return (
      <div className="flex min-h-11 items-center gap-3 px-1">
        {name}
        <Select aria-label={row.name} selectedKey={row.value} isDisabled={row.disabled} onSelectionChange={(key) => key != null && send(row, String(key))} className="w-fit max-w-[55%]">
          <Select.Trigger className="min-h-8 gap-1.5 px-2.5 py-1 text-xs">
            <Select.Value className="truncate" />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover className="pro">
            <ListBox>
              {row.options.map((o) => (
                <ListBox.Item key={o} id={o} textValue={o}>
                  {o}
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
      </div>
    );
  const script = row.domain === 'script';
  return (
    <div className="flex min-h-11 items-center gap-3 px-1">
      {name}
      <Button size="sm" variant="secondary" isDisabled={row.disabled || row.running} onPress={() => send(row)} aria-label={`${script ? 'Run' : 'Press'} ${row.name}`}>
        <HugeiconsIcon icon={script ? PlayIcon : CursorPointer01Icon} size={14} />
        {row.running ? 'Running' : script ? 'Run' : 'Press'}
      </Button>
    </div>
  );
}

export default function ControlListCard({ model: m }: DesignedWidgetProps<ControlListModel>) {
  const { call, setOptimistic } = useServiceCall();
  const send = (row: ControlRow, value?: boolean | number | string) => {
    const { service, data } = controlCall(row, value);
    if (row.kind !== 'button') setOptimistic(row.id, row.kind === 'switch' ? (value ? 'on' : 'off') : String(value));
    void call(row.domain, service, data, row.id);
  };
  return (
    <ListCard title="Controls" icon={SlidersHorizontalIcon} empty={m.rows.length === 0 && 'Choose helpers or scripts in the card settings'}>
      {m.rows.map((r) => (
        <li key={r.id}>
          <Row row={r} send={send} />
        </li>
      ))}
    </ListCard>
  );
}
