import { createElement, lazy, type ComponentType, type FC } from 'react';
import type { EmbeddedEngineId } from './types';

export interface LazySimulatorProps {
  initialState?: Record<string, unknown>;
  compact?: boolean;
  fallbackSvg?: string;
}

function lazyStandaloneSim<TState>(
  importer: () => Promise<FC<{ initialState?: Partial<TState>; compact?: boolean }>>
): ComponentType<LazySimulatorProps> {
  return lazy(async () => {
    const Comp = await importer();
    const Wrapped: ComponentType<LazySimulatorProps> = ({ initialState, compact }) =>
      createElement(Comp, {
        initialState: initialState as Partial<TState> | undefined,
        compact,
      });
    return { default: Wrapped };
  });
}

export const ENGINE_LOADERS: Record<
  Exclude<EmbeddedEngineId, 'model-3d'>,
  ComponentType<LazySimulatorProps>
> = {
  circuit: lazyStandaloneSim(async () => (await import('../AutomotiveCircuitSimulator')).AutomotiveCircuitSimulator),
  relay: lazyStandaloneSim(async () => (await import('../RelaySimulator')).RelaySimulator),
  motor: lazyStandaloneSim(async () => (await import('../ElectricMotorSimulator')).ElectricMotorSimulator),
  'can-lin': lazyStandaloneSim(async () => (await import('../CanLinSimulator')).CanLinSimulator),
  vacuum: lazyStandaloneSim(async () => (await import('../VacuumBoostSimulator')).VacuumBoostSimulator),
  sensor: lazyStandaloneSim(async () => (await import('../SensorDividerSimulator')).SensorDividerSimulator),
  charging: lazyStandaloneSim(async () => (await import('../ChargingBatterySimulator')).ChargingBatterySimulator),
  ignition: lazyStandaloneSim(async () => (await import('../IgnitionLabSimulator')).IgnitionLabSimulator),
  pwm: lazyStandaloneSim(async () => (await import('../PwmHBridgeSimulator')).PwmHBridgeSimulator),
  scope: lazy(() => import('./MiniScopeViewer').then((m) => ({ default: m.MiniScopeViewer }))),
  'hotspot-svg': lazy(() =>
    import('./HotspotSvgViewer').then((m) => ({ default: m.HotspotSvgViewer }))
  ),
  'probe-trace': lazy(() =>
    import('./ProbeTraceViewer').then((m) => ({ default: m.ProbeTraceViewer }))
  ),
  'fluid-pressure': lazy(() =>
    import('./FluidPressureViewer').then((m) => ({ default: m.FluidPressureViewer }))
  ),
};
