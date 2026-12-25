export type EmbeddedEngineId =
  | 'circuit'
  | 'relay'
  | 'motor'
  | 'can-lin'
  | 'vacuum'
  | 'sensor'
  | 'charging'
  | 'ignition'
  | 'pwm'
  | 'scope'
  | 'hotspot-svg'
  | 'probe-trace'
  | 'fluid-pressure'
  | 'model-3d';

export interface SimulatorSpec {
  engine: EmbeddedEngineId;
  title?: string;
  task?: string;
  activationMode?: 'auto' | 'click';
  fullscreenUrl?: string;
  config?: Record<string, unknown>;
}
