import { residence } from './residence';
import { students } from './students';
import type { Scenario } from './helpers';

export const SCENARIOS: Scenario[] = [residence, students];

export function scenarioById(id: string): Scenario {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}

/** the prepared scenario nearest to a free command (by shared keywords) */
export function nearestScenario(command: string): Scenario {
  const text = command.toLowerCase();
  let best = SCENARIOS[0];
  let bestScore = 0;
  for (const s of SCENARIOS) {
    const score = s.keywords.reduce((n, k) => (text.includes(k) ? n + 1 : n), 0);
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return best;
}
