// The actions the interface calls. It also owns the simulation clock.

import { World } from '../engine/world';
import { Director, resolveApproval } from './director';
import { SCENARIOS, nearestScenario, scenarioById } from './scenarios';
import { store } from './store';
import type { Aspect, Beat, Quality, Source } from './types';

export const world = new World();
export const director = new Director(world);

/** the longest real step taken in one frame, so a stalled tab does not jump */
const MAX_FRAME = 0.1;

export function tick(realDt: number): void {
  const s = store.get();
  if (s.run !== 'running') return;
  const dt = Math.min(realDt, MAX_FRAME) * s.speed;
  store.set({ time: s.time + dt });
  world.tick(dt);
  director.tick(dt);
}

export const controller = {
  scenarios: SCENARIOS,

  startScenario(id: string, customCommand?: string): void {
    const sc = scenarioById(id);
    store.reset();
    world.reset();
    let beats: Beat[] = sc.beats();
    if (customCommand) {
      const i = beats.findIndex((b) => b.t === 'ceoType');
      const note: Beat = {
        t: 'ea',
        text: `ملاحظة: نحن في الوضع التجريبي. سأعرض لك أقرب سيناريو مُعدّ مسبقًا لطلبك: «${sc.title}». كل ما سيظهر مثال توضيحي.`,
      };
      beats = [...beats.slice(0, i), { t: 'ceoType', text: customCommand }, note, ...beats.slice(i + 1)];
    }
    director.load(beats);
    store.set({ scenario: sc.id, run: 'running' });
  },

  sendCommand(text: string): void {
    const t = text.trim();
    if (!t) return;
    if (store.get().mode === 'live') {
      store.set((s) => ({
        chat: [...s.chat, { id: Date.now(), at: s.time, from: 'system', text: 'الوضع الحي يُبنى في المرحلة الثانية. جرّب الوضع التجريبي الآن.', source: 'live' }],
      }));
      return;
    }
    controller.startScenario(nearestScenario(t).id, t);
  },

  play(): void {
    const s = store.get();
    if (s.run === 'idle' || s.run === 'finished') controller.startScenario(s.scenario ?? SCENARIOS[0].id);
    else store.set({ run: 'running' });
  },
  pause(): void {
    if (store.get().run === 'running') store.set({ run: 'paused' });
  },
  togglePlay(): void {
    store.get().run === 'running' ? controller.pause() : controller.play();
  },
  setSpeed(speed: number): void {
    store.set({ speed: Math.max(0.25, Math.min(32, speed)) });
  },
  setMode(mode: Source): void {
    store.set({ mode });
  },

  pendingApproval() {
    return store.get().approvals.find((a) => a.status === 'pending');
  },
  approve(): void {
    const a = controller.pendingApproval();
    if (a) resolveApproval(a.id, 'approved');
  },
  reject(): void {
    const a = controller.pendingApproval();
    if (a) resolveApproval(a.id, 'rejected');
  },

  selectAgent(id?: string): void {
    store.set({ selected: id });
  },
  setRecording(on: boolean): void {
    store.ui({ recording: on });
  },
  setAspect(aspect: Aspect): void {
    store.ui({ aspect });
  },
  setAutoApprove(on: boolean): void {
    store.ui({ autoApprove: on });
    if (on && controller.pendingApproval()) setTimeout(() => controller.approve(), 1500);
  },
  setQuality(q: Quality): void {
    store.ui({ quality: q });
  },
  showReport(on: boolean): void {
    store.ui({ showReport: on });
  },
};

export type Controller = typeof controller;
