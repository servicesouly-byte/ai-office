// The one state of the office. The scene draws it and the interface shows it.

import { useSyncExternalStore } from 'react';
import { AGENTS } from '../data/agents';
import type { AgentState, OfficeState } from './types';

type Listener = () => void;

export function initialAgents(): Record<string, AgentState> {
  const out: Record<string, AgentState> = {};
  for (const a of AGENTS) out[a.id] = { id: a.id, status: 'available', progress: 0, log: [] };
  return out;
}

export function initialState(): OfficeState {
  return {
    mode: 'demo',
    run: 'idle',
    speed: 1,
    time: 0,
    agents: initialAgents(),
    tasks: [],
    messages: [],
    chat: [],
    approvals: [],
    fx: [],
    ui: { recording: false, aspect: '16:9', autoApprove: false, quality: 'auto', qualityLevel: 'high', showReport: false },
    server: { connected: false },
    dms: {},
  };
}

let state: OfficeState = initialState();
const listeners = new Set<Listener>();

export const store = {
  get(): OfficeState {
    return state;
  },
  set(patch: Partial<OfficeState> | ((s: OfficeState) => Partial<OfficeState>)): void {
    const p = typeof patch === 'function' ? patch(state) : patch;
    state = { ...state, ...p };
    listeners.forEach((l) => l());
  },
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** change one employee's state */
  agent(id: string, patch: Partial<AgentState> | ((a: AgentState) => Partial<AgentState>)): void {
    store.set((s) => {
      const cur = s.agents[id];
      if (!cur) return {};
      const p = typeof patch === 'function' ? patch(cur) : patch;
      return { agents: { ...s.agents, [id]: { ...cur, ...p } } };
    });
  },
  ui(patch: Partial<OfficeState['ui']>): void {
    store.set((s) => ({ ui: { ...s.ui, ...patch } }));
  },
  reset(keepUi = true): void {
    const ui = state.ui;
    const mode = state.mode;
    const speed = state.speed;
    state = { ...initialState(), mode, speed, ui: keepUi ? { ...ui, showReport: false } : initialState().ui };
    listeners.forEach((l) => l());
  },
};

export function useStore<T>(select: (s: OfficeState) => T): T {
  return useSyncExternalStore(store.subscribe, () => select(state), () => select(state));
}
