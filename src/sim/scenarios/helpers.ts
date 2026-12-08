// Shorthands for writing demo scenarios.

import type { AgentStatus, Beat, Report, TaskDef, WalkTarget } from '../types';
import { store } from '../store';

export interface Scenario {
  id: string;
  title: string;
  /** the command the CEO types */
  command: string;
  /** words that make a free command pick this scenario */
  keywords: string[];
  beats: () => Beat[];
}

export const MANAGERS = ['ahmed', 'abdullah', 'amal', 'mohammed'];

export const caption = (text: string, sub?: string): Beat => ({ t: 'caption', text, sub });
export const ceo = (text: string): Beat => ({ t: 'ceoType', text });
export const ea = (text: string): Beat => ({ t: 'ea', text });
export const say = (who: string, text: string, to?: string): Beat => ({ t: 'say', who, text, to });
export const status = (who: string | string[], s: AgentStatus): Beat => ({ t: 'status', who, status: s });
export const walk = (who: string[], to: WalkTarget, wait = true): Beat => ({ t: 'walk', who, to, wait });
export const plan = (tasks: TaskDef[]): Beat => ({ t: 'plan', tasks });
export const assign = (task: string, from = 'sara'): Beat => ({ t: 'assign', task, from });
export const brief = (from: string, to: string[]): Beat => ({ t: 'brief', from, to });
export const work = (task: string, dur: number): Beat => ({ t: 'work', task, dur });
export const handoff = (from: string, to: string, text: string): Beat => ({ t: 'handoff', from, to, text });
export const join = (...tasks: string[]): Beat => ({ t: 'join', tasks });
export const approval = (title: string, details: string, by = 'sara'): Beat => ({ t: 'approval', title, details, by, walk: true });
export const report = (build: () => Report): Beat => ({ t: 'report', build });
export const fx = (kind: string): Beat => ({ t: 'fx', kind });
export const focus = (who: string): Beat => ({ t: 'focus', who });
export const wait = (dur: number): Beat => ({ t: 'wait', dur });

/** the decision on the last approval of the run */
export function lastDecision(): 'approved' | 'rejected' | 'pending' | 'none' {
  const a = store.get().approvals;
  return a.length ? a[a.length - 1].status : 'none';
}

/** the titles of the tasks that are really done */
export function doneTitles(): string[] {
  return store.get().tasks.filter((t) => t.status === 'done').map((t) => t.title);
}
