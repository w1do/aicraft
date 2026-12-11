import type { ScenarioNodeKind } from '../../lib/client/i18n';

/**
 * Сценарная схема демо-холста: стартовое состояние, общее для интерактивной
 * (React Flow) и статичной мобильной версий. Координаты — в единицах холста.
 */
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

export const SCENARIO_NODES: readonly ScenarioNodeSpec[] = [
  { id: 'start', kind: 'start', x: 0, y: 0 },
  { id: 'reply', kind: 'reply', x: 260, y: 0 },
  { id: 'capture', kind: 'capture', x: 520, y: 0 },
  { id: 'operator', kind: 'operator', x: 780, y: 0 },
  { id: 'fallback', kind: 'fallback', x: 260, y: 168 },
];

export const SCENARIO_EDGES: readonly ScenarioEdgeSpec[] = [
  { id: 'start-reply', source: 'start', target: 'reply', kind: 'wait' },
  { id: 'reply-capture', source: 'reply', target: 'capture', kind: 'wait' },
  { id: 'capture-operator', source: 'capture', target: 'operator', kind: 'continue' },
  { id: 'reply-fallback', source: 'reply', target: 'fallback', kind: 'continue' },
];

/** Шаги, которые посетитель может добавить из мини-палитры. */
export const PALETTE_KINDS: readonly ScenarioNodeKind[] = ['reply', 'capture', 'operator', 'fallback'];

/** Цветовой акцент узла: держим в одном месте для холста и статичной схемы. */
export const NODE_ACCENT: Record<ScenarioNodeKind, string> = {
  start: 'bg-emerald-400',
  reply: 'bg-sky-400',
  capture: 'bg-[var(--primary,#7c5cff)]',
  operator: 'bg-amber-400',
  fallback: 'bg-rose-400',
};
