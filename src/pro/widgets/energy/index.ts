/**
 * The three Energy widgets (rebuild, Phase 3e) replace the old eight; designs chosen in Phase 4. They read one shared model
 * (`energyStore`), published by `EnergyDataBridge`. Definitions live in `widgets.ts`.
 */
import EnergyFlowCard from './EnergyFlowCard';
import EnergyNowCard from './EnergyNowCard';
import EnergyTodayCard from './EnergyTodayCard';
import { energyWidgets } from './widgets';

export const { energyNowWidget, energyTodayWidget, energyFlowWidget } = energyWidgets({ now: EnergyNowCard, today: EnergyTodayCard, flow: EnergyFlowCard });
