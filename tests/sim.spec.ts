// Tests of the simulation without a browser: data, plan, path finding, clock, director, quality.

import { test, expect } from '@playwright/test';
import { AGENTS } from '../src/data/agents';
import { DEPARTMENTS } from '../src/data/departments';
import { SEATS, checkLayout } from '../src/data/layout';
import { NavGrid } from '../src/engine/nav';
import { QualityGovernor } from '../src/engine/quality';
import { controller, director, tick, world } from '../src/sim/controller';
import { nearestScenario, SCENARIOS } from '../src/sim/scenarios';
import { store } from '../src/sim/store';

test('18 employees: CEO, assistant, and a manager with three specialists per department', () => {
  expect(AGENTS).toHaveLength(18);
  expect(new Set(AGENTS.map((a) => a.id)).size).toBe(18);
  for (const d of DEPARTMENTS.filter((d) => d.id !== 'exec')) {
    const team = AGENTS.filter((a) => a.dept === d.id);
    expect(team.filter((a) => a.kind === 'manager')).toHaveLength(1);
    expect(team.filter((a) => a.kind === 'specialist')).toHaveLength(3);
  }
  expect(AGENTS.find((a) => a.id === 'ceo')?.name).toBe('عبدالرحمن');
  expect(AGENTS.filter((a) => a.kind === 'human')).toHaveLength(1);
});

test('every employee has a seat that is not inside a wall or furniture', () => {
  expect(checkLayout()).toEqual([]);
  const nav = new NavGrid();
  for (const a of AGENTS) expect(nav.blockedAt(SEATS[a.id]), a.id).toBe(false);
});

test('paths never cross a wall or a desk, and reach the target', () => {
  const nav = new NavGrid();
  const ids = AGENTS.map((a) => a.id);
  for (let i = 0; i < ids.length; i++) {
    const from = SEATS[ids[i]];
    const to = SEATS[ids[(i + 7) % ids.length]];
    const path = nav.findPath(from, to);
    expect(path.length).toBeGreaterThan(0);
    let prev = { x: from.x, z: from.z };
    for (const p of path) {
      expect(nav.lineFree(prev, p), `${ids[i]} segment`).toBe(true);
      prev = p;
    }
    const end = path[path.length - 1];
    expect(Math.hypot(end.x - to.x, end.z - to.z)).toBeLessThan(0.01);
  }
});

test('smoothing shortens a path to a few straight segments', () => {
  const nav = new NavGrid();
  const path = nav.findPath(SEATS.sara, SEATS.fatima);
  expect(path.length).toBeLessThan(8);
});

test('the clock advances by the time step times the speed, and stops when paused', () => {
  controller.startScenario('residence');
  controller.setSpeed(2);
  const t0 = store.get().time;
  tick(0.05);
  expect(store.get().time - t0).toBeCloseTo(0.1, 6);
  controller.pause();
  tick(0.05);
  expect(store.get().time - t0).toBeCloseTo(0.1, 6);
  controller.play();
  controller.setSpeed(4);
  tick(0.05);
  expect(store.get().time - t0).toBeCloseTo(0.3, 6);
});

function runHeadless(maxSteps = 40_000, decide: 'approved' | 'rejected' = 'approved') {
  let steps = 0;
  while (store.get().run !== 'finished' && steps++ < maxSteps) {
    tick(0.1);
    if (controller.pendingApproval()) decide === 'approved' ? controller.approve() : controller.reject();
  }
  return steps;
}

for (const sc of SCENARIOS) {
  test(`scenario "${sc.id}" plays to the report, all tasks done, labelled as an illustrative example`, () => {
    controller.startScenario(sc.id);
    controller.setSpeed(1);
    runHeadless();
    const s = store.get();
    expect(s.run).toBe('finished');
    expect(s.tasks.length).toBeGreaterThan(0);
    expect(s.tasks.every((t) => t.status === 'done' && t.source === 'demo')).toBe(true);
    expect(s.report?.source).toBe('demo');
    expect(s.report?.summary).toContain('مثال توضيحي');
    expect(s.approvals.at(-1)?.status).toBe('approved');
    // everybody is back and nobody is still walking
    for (const a of AGENTS) expect(world.isMoving(a.id)).toBe(false);
    expect(director.done).toBe(true);
  });
}

test('a rejected approval is reported as rejected, not as done', () => {
  controller.startScenario('residence');
  runHeadless(40_000, 'rejected');
  const s = store.get();
  expect(s.approvals.at(-1)?.status).toBe('rejected');
  expect(s.report?.summary).toContain('رفض');
});

test('a free command picks the nearest prepared scenario', () => {
  expect(nearestScenario('أريد حملة إعلانية لطلاب الجامعة').id).toBe('students');
  expect(nearestScenario('عميل يحتاج تصديق عقد الزواج من السفارة').id).toBe('residence');
});

test('adaptive quality lowers the level when frames get slow, then raises it again', () => {
  const g = new QualityGovernor();
  let level = g.level;
  for (let i = 0; i < 200; i++) level = g.sample(60, 0.06, true) ?? level;
  expect(level).toBe('low');
  for (let i = 0; i < 2000; i++) level = g.sample(12, 0.012, true) ?? level;
  expect(level).not.toBe('low');
});
