// The director plays a list of steps (beats) in simulation time.
// A demo scenario and, later, a real task both reach the office through it.

import { agent, managerOf } from '../data/agents';
import type { World } from '../engine/world';
import { store } from './store';
import type { AgentStatus, Beat, Deliverable, Task } from './types';

let seq = 1;
const nextId = () => seq++;

/** how long a line stays in a bubble, in simulation seconds */
export function readTime(text: string): number {
  return Math.min(5, 1.4 + text.length * 0.045);
}

interface Work {
  task: string;
  who: string;
  dur: number;
  elapsed: number;
  live?: Promise<Deliverable>;
  liveResult?: Deliverable;
  liveError?: string;
}

export class Director {
  private beats: Beat[] = [];
  private index = 0;
  private blocker: (() => boolean) | null = null;
  private works: Work[] = [];
  private typing: { id: number; text: string; shown: number } | null = null;
  done = false;

  constructor(private world: World) {
    world.onArrive = (id) => this.arrived(id);
  }

  load(beats: Beat[]): void {
    this.beats = beats;
    this.index = 0;
    this.blocker = null;
    this.works = [];
    this.typing = null;
    this.done = false;
  }

  get position(): { index: number; total: number } {
    return { index: this.index, total: this.beats.length };
  }

  /** advance by dt simulation seconds */
  tick(dt: number): void {
    if (dt <= 0) return;
    const now = store.get().time;
    this.tickTyping(dt);
    this.tickWorks(dt);
    this.expireBubbles(now);
    let guard = 0;
    while (!this.done && guard++ < 200) {
      if (this.blocker) {
        if (!this.blocker()) return;
        this.blocker = null;
      }
      if (this.index >= this.beats.length) {
        if (this.works.length === 0) {
          this.done = true;
          store.set({ run: 'finished' });
        }
        return;
      }
      this.run(this.beats[this.index++]);
    }
  }

  // ---- helpers --------------------------------------------------------------

  private until(simTime: number): () => boolean {
    return () => store.get().time >= simTime;
  }

  private status(who: string | string[], status: AgentStatus): void {
    for (const id of Array.isArray(who) ? who : [who]) store.agent(id, { status });
  }

  private log(id: string, text: string): void {
    const at = store.get().time;
    store.agent(id, (a) => ({ log: [...a.log, { at, text }].slice(-60) }));
  }

  private bubble(id: string, text: string): number {
    const now = store.get().time;
    const dur = readTime(text);
    store.agent(id, { bubble: { text, until: now + dur + 0.6 } });
    return dur;
  }

  private message(from: string, text: string, kind: 'say' | 'handoff' | 'assign' | 'brief' | 'system', to?: string): void {
    const at = store.get().time;
    store.set((s) => ({ messages: [...s.messages, { id: nextId(), at, from, to, text, kind }].slice(-200) }));
  }

  private pass(from: string, to: string): void {
    const at = store.get().time;
    store.set((s) => ({ fx: [...s.fx.filter((f) => at - f.at < 6), { id: nextId(), kind: 'pass', from, to, at }] }));
  }

  private task(id: string): Task {
    const t = store.get().tasks.find((x) => x.id === id);
    if (!t) throw new Error(`no task ${id}`);
    return t;
  }

  private patchTask(id: string, patch: Partial<Task>): void {
    store.set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  }

  private expireBubbles(now: number): void {
    const agents = store.get().agents;
    for (const id in agents) {
      const b = agents[id].bubble;
      if (b && b.until < now) store.agent(id, { bubble: undefined });
    }
  }

  private arrived(id: string): void {
    const c = this.world.get(id);
    const a = store.get().agents[id];
    if (!a || a.status !== 'moving') return;
    let next: AgentStatus = 'available';
    if (c.place === 'meeting') next = 'meeting';
    else if (a.task && this.works.some((w) => w.who === id)) next = 'working';
    store.agent(id, { status: next });
  }

  private tickTyping(dt: number): void {
    if (!this.typing) return;
    const t = this.typing;
    t.shown = Math.min(t.text.length, t.shown + dt * 28);
    const n = Math.floor(t.shown);
    const finished = n >= t.text.length;
    store.set((s) => ({
      chat: s.chat.map((m) => (m.id === t.id ? { ...m, text: t.text.slice(0, n), typing: !finished } : m)),
    }));
    if (finished) this.typing = null;
  }

  private tickWorks(dt: number): void {
    if (!this.works.length) return;
    const finished: Work[] = [];
    for (const w of this.works) {
      w.elapsed += dt;
      let p = Math.min(1, w.elapsed / w.dur);
      // a live task never shows as done before its real output arrives
      if (w.live && !w.liveResult && !w.liveError) p = Math.min(p, 0.95);
      const pct = Math.round(p * 100);
      const t = this.task(w.task);
      if (pct !== t.progress) {
        this.patchTask(w.task, { progress: pct });
        store.agent(w.who, { progress: pct });
      }
      if (w.liveError) finished.push(w);
      else if (p >= 1 && (!w.live || w.liveResult)) finished.push(w);
    }
    for (const w of finished) {
      this.works = this.works.filter((x) => x !== w);
      const t = this.task(w.task);
      if (w.liveError) {
        this.patchTask(w.task, { status: 'blocked' });
        this.log(w.who, `تعذّر إكمال المهمة: ${w.liveError}`);
      } else {
        const output = w.liveResult ?? t.output;
        this.patchTask(w.task, { status: 'done', progress: 100, output });
        this.log(w.who, `أنهى المهمة: ${t.title}`);
      }
      const still = this.works.find((x) => x.who === w.who);
      const st = store.get().agents[w.who];
      store.agent(w.who, { task: still?.task, progress: still ? st.progress : 0, status: st.status === 'moving' ? 'moving' : still ? 'working' : 'available' });
    }
  }

  // ---- beats ----------------------------------------------------------------

  private run(b: Beat): void {
    const s = store.get();
    const now = s.time;
    switch (b.t) {
      case 'caption':
        store.set({ caption: { text: b.text, sub: b.sub, at: now } });
        break;
      case 'ceoType': {
        const id = nextId();
        store.set((st) => ({ chat: [...st.chat, { id, at: now, from: 'ceo', text: '', typing: true, source: st.mode }] }));
        this.typing = { id, text: b.text, shown: 0 };
        store.set({ follow: 'ceo' });
        this.blocker = () => this.typing === null;
        break;
      }
      case 'ea': {
        store.set((st) => ({ chat: [...st.chat, { id: nextId(), at: now, from: 'sara', text: b.text, source: st.mode }] }));
        const dur = this.bubble('sara', b.text);
        this.log('sara', b.text);
        this.blocker = this.until(now + dur);
        break;
      }
      case 'say': {
        const dur = this.bubble(b.who, b.text);
        this.message(b.who, b.text, 'say', b.to);
        this.log(b.who, b.text);
        this.blocker = this.until(now + dur);
        break;
      }
      case 'status':
        this.status(b.who, b.status);
        break;
      case 'walk': {
        for (const id of b.who) {
          this.world.walk(id, b.to, b.who);
          store.agent(id, { status: 'moving' });
        }
        if (b.wait) this.blocker = () => b.who.every((id) => !this.world.isMoving(id));
        break;
      }
      case 'plan': {
        const tasks: Task[] = b.tasks.map((d) => ({
          id: d.id,
          title: d.title,
          detail: d.detail,
          dept: d.dept,
          assignee: d.assignee,
          assignedBy: 'sara',
          status: 'planned',
          progress: 0,
          output: d.output,
          source: s.mode,
        }));
        store.set({ tasks });
        this.message('sara', `خطة من ${tasks.length} مهام`, 'system');
        this.blocker = this.until(now + 1);
        break;
      }
      case 'assign': {
        const t = this.task(b.task);
        const mgr = managerOf(t.dept).id;
        const to = b.from === mgr ? t.assignee : mgr;
        this.pass(b.from, to);
        this.patchTask(b.task, { status: 'assigned', assignedBy: b.from });
        this.message(b.from, `«${t.title}» → ${agent(to).name}`, 'assign', to);
        this.log(to, `استلم مهمة: ${t.title}`);
        this.blocker = this.until(now + 1.1);
        break;
      }
      case 'brief': {
        for (const to of b.to) {
          this.pass(b.from, to);
          const t = store.get().tasks.find((x) => x.assignee === to && x.status !== 'done');
          if (t) {
            this.patchTask(t.id, { assignedBy: b.from });
            this.log(to, `كلّفه ${agent(b.from).name}: ${t.title}`);
            this.message(b.from, `«${t.title}» → ${agent(to).name}`, 'brief', to);
          }
          store.agent(to, { status: 'analysing' });
        }
        this.blocker = this.until(now + 1.3);
        break;
      }
      case 'work': {
        const t = this.task(b.task);
        const w: Work = { task: t.id, who: t.assignee, dur: b.dur, elapsed: 0 };
        if (b.live) {
          w.live = b.live();
          w.live.then((r) => (w.liveResult = r)).catch((e) => (w.liveError = String(e?.message ?? e)));
        }
        this.works.push(w);
        this.patchTask(t.id, { status: 'in_progress' });
        const st = store.get().agents[t.assignee];
        store.agent(t.assignee, { task: t.id, progress: 0, status: st.status === 'moving' ? 'moving' : 'working' });
        this.log(t.assignee, `بدأ العمل: ${t.title}`);
        store.set({ follow: t.assignee });
        break;
      }
      case 'handoff': {
        this.pass(b.from, b.to);
        const dur = this.bubble(b.from, b.text);
        this.message(b.from, b.text, 'handoff', b.to);
        this.log(b.from, `سلّم إلى ${agent(b.to).name}: ${b.text}`);
        this.log(b.to, `استلم من ${agent(b.from).name}`);
        this.blocker = this.until(now + Math.max(1.2, dur * 0.8));
        break;
      }
      case 'join': {
        this.blocker = () => b.tasks.every((id) => {
          const t = store.get().tasks.find((x) => x.id === id);
          return !t || t.status === 'done' || t.status === 'blocked';
        });
        break;
      }
      case 'approval': {
        const id = nextId();
        const ask = () => {
          store.set((st) => ({ approvals: [...st.approvals, { id, title: b.title, details: b.details, by: b.by, status: 'pending', source: st.mode }] }));
          store.agent(b.by, { status: 'awaiting' });
          this.log(b.by, `طلب موافقة: ${b.title}`);
          if (store.get().ui.autoApprove) {
            const at = store.get().time + 2.5;
            this.blocker = () => {
              if (store.get().time >= at) resolveApproval(id, 'approved');
              return this.approvalResolved(id);
            };
          } else {
            this.blocker = () => this.approvalResolved(id);
          }
        };
        store.set({ follow: b.by });
        if (b.walk) {
          this.world.walk(b.by, 'ceo');
          store.agent(b.by, { status: 'moving' });
          let asked = false;
          this.blocker = () => {
            if (!asked && !this.world.isMoving(b.by)) {
              asked = true;
              ask();
            }
            return false;
          };
        } else {
          ask();
        }
        break;
      }
      case 'report': {
        const r = b.build();
        store.set({ report: r });
        store.ui({ showReport: true });
        this.blocker = this.until(now + 0.5);
        break;
      }
      case 'fx':
        store.set((st) => ({ fx: [...st.fx, { id: nextId(), kind: b.kind, at: now }] }));
        break;
      case 'focus':
        store.set({ follow: b.who });
        break;
      case 'wait':
        this.blocker = this.until(now + b.dur);
        break;
    }
  }

  private approvalResolved(id: number): boolean {
    const a = store.get().approvals.find((x) => x.id === id);
    return !!a && a.status !== 'pending';
  }
}

export function resolveApproval(id: number, decision: 'approved' | 'rejected'): void {
  const a = store.get().approvals.find((x) => x.id === id);
  if (!a || a.status !== 'pending') return;
  store.set((s) => ({ approvals: s.approvals.map((x) => (x.id === id ? { ...x, status: decision } : x)) }));
  const at = store.get().time;
  const reply = decision === 'approved' ? 'تم، شكرًا أستاذ عبدالرحمن.' : 'حاضر، سنعدّلها ونعود إليك.';
  store.agent(a.by, { status: 'available', bubble: { text: reply, until: at + readTime(reply) + 0.6 } });
  store.set((s) => ({
    chat: [
      ...s.chat,
      { id: nextId(), at, from: 'ceo', text: decision === 'approved' ? `✅ موافق: ${a.title}` : `❌ مرفوض: ${a.title}`, source: s.mode },
    ],
  }));
}
