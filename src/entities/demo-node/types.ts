import type { ScenarioNodeKind } from '../../shared/lib/i18n';

export type ScenarioEdgeKind = 'wait' | 'continue';

export interface ScenarioNodeSpec {
  id: string;
  kind: ScenarioNodeKind;
  x: number;
  y: number;
}

export interface ScenarioEdgeSpec {
  id: string;
  source: string;
  target: string;
  kind: ScenarioEdgeKind;
}

export interface DemoNodeData {
  kind: ScenarioNodeKind;
  label: string;
  hint: string;
}
