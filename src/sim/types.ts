import type { DeptId } from '../data/departments';

export type AgentStatus = 'available' | 'analysing' | 'working' | 'meeting' | 'moving' | 'awaiting';

export const STATUS_LABEL: Record<AgentStatus, string> = {
  available: 'متاح',
  analysing: 'يحلّل',
  working: 'يعمل',
  meeting: 'في اجتماع',
  moving: 'يتحرك',
  awaiting: 'بانتظار الموافقة',
};

export const STATUS_COLOR: Record<AgentStatus, string> = {
  available: '#22c55e',
  analysing: '#eab308',
  working: '#3b82f6',
  meeting: '#a855f7',
  moving: '#94a3b8',
  awaiting: '#f97316',
};

export type Source = 'demo' | 'live';

export interface Deliverable {
  title: string;
  summary: string;
  bullets?: string[];
  content?: string;
  file?: string;
}

export interface Task {
  id: string;
  title: string;
  detail?: string;
  dept: DeptId;
  assignee: string;
  assignedBy: string;
  status: 'planned' | 'assigned' | 'in_progress' | 'done' | 'blocked';
  progress: number;
  output?: Deliverable;
  source: Source;
}

export interface TaskDef {
  id: string;
  title: string;
  detail?: string;
  dept: DeptId;
  assignee: string;
  output?: Deliverable;
}

export interface Report {
  title: string;
  summary: string;
  highlights: string[];
  nextSteps: string[];
  source: Source;
}

export type WalkTarget = 'meeting' | 'home' | 'ceo' | { near: string };

export type Beat =
  | { t: 'caption'; text: string; sub?: string }
  | { t: 'ceoType'; text: string }
  | { t: 'ea'; text: string }
  | { t: 'say'; who: string; to?: string; text: string }
  | { t: 'status'; who: string | string[]; status: AgentStatus }
  | { t: 'walk'; who: string[]; to: WalkTarget; wait?: boolean }
  | { t: 'plan'; tasks: TaskDef[] }
  | { t: 'assign'; task: string; from: string }
  | { t: 'brief'; from: string; to: string[] }
  | { t: 'work'; task: string; dur: number; live?: () => Promise<Deliverable> }
  | { t: 'handoff'; from: string; to: string; text: string }
  | { t: 'join'; tasks: string[] }
  | { t: 'approval'; title: string; details: string; by: string; walk?: boolean }
  | { t: 'report'; build: () => Report }
  | { t: 'fx'; kind: string }
  | { t: 'focus'; who: string }
  | { t: 'wait'; dur: number };

export interface AgentState {
  id: string;
  status: AgentStatus;
  task?: string;
  progress: number;
  bubble?: { text: string; until: number };
  log: { at: number; text: string }[];
}

export interface Message {
  id: number;
  at: number;
  from: string;
  to?: string;
  text: string;
  kind: 'say' | 'handoff' | 'assign' | 'brief' | 'system';
}

export interface ChatMessage {
  id: number;
  at: number;
  from: 'ceo' | 'sara' | 'system';
  text: string;
  /** shown while the CEO is still typing */
  typing?: boolean;
  source: Source;
}

export interface Approval {
  id: number;
  title: string;
  details: string;
  by: string;
  status: 'pending' | 'approved' | 'rejected';
  source: Source;
}

export interface Fx {
  id: number;
  kind: string;
  from?: string;
  to?: string;
  at: number;
}

export type RunState = 'idle' | 'running' | 'paused' | 'finished';
export type Aspect = '16:9' | '9:16';
export type Quality = 'auto' | 'high' | 'medium' | 'low';

export interface OfficeState {
  mode: Source;
  run: RunState;
  speed: number;
  time: number;
  scenario?: string;
  caption?: { text: string; sub?: string; at: number };
  agents: Record<string, AgentState>;
  tasks: Task[];
  messages: Message[];
  chat: ChatMessage[];
  approvals: Approval[];
  report?: Report;
  follow?: string;
  selected?: string;
  fx: Fx[];
  ui: {
    recording: boolean;
    aspect: Aspect;
    autoApprove: boolean;
    quality: Quality;
    /** the level the adaptive quality picked */
    qualityLevel: 'high' | 'medium' | 'low';
    showReport: boolean;
  };
  server: { connected: boolean };
  dms: Record<string, { from: string; text: string; at: number }[]>;
}
