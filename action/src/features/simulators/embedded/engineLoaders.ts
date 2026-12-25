import { lazy, type ComponentType } from 'react';
import type { EmbeddedEngineId } from './types';

export interface LazySimulatorProps {
  initialState?: Record<string, unknown>;
  compact?: boolean;
  fallbackSvg?: string;
}

export const ENGINE_LOADERS: Record<
  Exclude<EmbeddedEngineId, 'model-3d'>,
  ComponentType<LazySimulatorProps>
> = {
  circuit: lazy(() =>
    import('../AutomotiveCircuitSimulator').then((m) => ({
      default: m.AutomotiveCircuitSimulator as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
  relay: lazy(() =>
    import('../RelaySimulator').then((m) => ({
      default: m.RelaySimulator as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
  motor: lazy(() =>
    import('../ElectricMotorSimulator').then((m) => ({
      default: m.ElectricMotorSimulator as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
  'can-lin': lazy(() =>
    import('../CanLinSimulator').then((m) => ({
      default: m.CanLinSimulator as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
  vacuum: lazy(() =>
    import('../VacuumBoostSimulator').then((m) => ({
      default: m.VacuumBoostSimulator as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
  sensor: lazy(() =>
    import('../SensorDividerSimulator').then((m) => ({
      default: m.SensorDividerSimulator as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
  charging: lazy(() =>
    import('../ChargingBatterySimulator').then((m) => ({
      default: m.ChargingBatterySimulator as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
  ignition: lazy(() =>
    import('../IgnitionLabSimulator').then((m) => ({
      default: m.IgnitionLabSimulator as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
  pwm: lazy(() =>
    import('../PwmHBridgeSimulator').then((m) => ({
      default: m.PwmHBridgeSimulator as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
  scope: lazy(() =>
    import('./MiniScopeViewer').then((m) => ({
      default: m.MiniScopeViewer as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
  'hotspot-svg': lazy(() =>
    import('./HotspotSvgViewer').then((m) => ({
      default: m.HotspotSvgViewer as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
  'probe-trace': lazy(() =>
    import('./ProbeTraceViewer').then((m) => ({
      default: m.ProbeTraceViewer as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
  'fluid-pressure': lazy(() =>
    import('./FluidPressureViewer').then((m) => ({
      default: m.FluidPressureViewer as unknown as ComponentType<LazySimulatorProps>,
    }))
  ),
};
