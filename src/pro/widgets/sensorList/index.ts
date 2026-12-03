import { lazy, useMemo } from 'react';
import { ChartLineData01Icon } from '@hugeicons/core-free-icons';
import { useDomainEntities } from '../shared/entities';
import { defineWidget } from '../types';
import { buildSensorList, type SensorListModel } from './model';

function useSensorListModel(): SensorListModel {
  const sensors = useDomainEntities('sensor');
  return useMemo(() => buildSensorList(sensors), [sensors]);
}

export const sensorListWidget = defineWidget<SensorListModel>({
  id: 'sensor_list',
  section: 'climate',
  title: 'Sensors',
  icon: ChartLineData01Icon,
  sizes: ['w', 't', 'l'],
  defaultSize: 'w',
  useModel: useSensorListModel,
  // Owner choice (DESIGN.md, 2026-12-03): rows, each with a sparkline of the last day.
  designs: [{ id: 'rows', name: 'Rows', description: 'Sensor readings in rows, each with a sparkline of the last day', Body: lazy(() => import('./SensorListCard')) }],
  value: (m) => (m.rows[0] ? `${m.rows[0].value}` : undefined),
  subtitle: (m) => `${m.rows.length} sensors`,
  fixture: {
    rows: [
      { id: 'sensor.living_temperature', name: 'Living room', value: '21.4 °C', deviceClass: 'temperature' },
      { id: 'sensor.living_humidity', name: 'Living room humidity', value: '46 %', deviceClass: 'humidity' },
      { id: 'sensor.office_co2', name: 'Office CO₂', value: '640 ppm', deviceClass: 'carbon_dioxide' }
    ]
  }
});
