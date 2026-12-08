import { useEffect, useRef, useState } from 'react';
import { agent } from '../data/agents';
import { dept } from '../data/departments';
import { controller } from '../sim/controller';
import { useStore } from '../sim/store';
import type { Task } from '../sim/types';
import { AgentName, SourceBadge, Tabs, fmtTime } from './common';

const TASK_STATUS: Record<Task['status'], { label: string; cls: string }> = {
  planned: { label: 'مخططة', cls: 'bg-slate-100 text-slate-600' },
  assigned: { label: 'مُسندة', cls: 'bg-yellow-100 text-yellow-800' },
  in_progress: { label: 'قيد العمل', cls: 'bg-blue-100 text-blue-800' },
  done: { label: 'منجزة', cls: 'bg-emerald-100 text-emerald-800' },
  blocked: { label: 'متوقفة', cls: 'bg-red-100 text-red-800' },
};

type Tab = 'tasks' | 'comms' | 'log';

export function TasksPanel() {
  const [tab, setTab] = useState<Tab>('tasks');
  return (
    <section className="flex h-full min-h-0 flex-col bg-white" data-testid="tasks-panel">
      <Tabs
        tabs={[
          { id: 'tasks', label: 'المهام' },
          { id: 'comms', label: 'التواصل' },
          { id: 'log', label: 'السجل' },
        ]}
        value={tab}
        onChange={setTab}
      />
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-3">
        {tab === 'tasks' && <TaskBoard />}
        {tab === 'comms' && <Comms />}
        {tab === 'log' && <Log />}
      </div>
    </section>
  );
}

function TaskBoard() {
  const tasks = useStore((s) => s.tasks);
  if (!tasks.length) return <p className="text-xs text-slate-500">لا توجد مهام بعد. ستظهر هنا عندما تقسّم سارة الطلب.</p>;
  const done = tasks.filter((t) => t.status === 'done').length;
  return (
    <div className="space-y-2" data-testid="task-board">
      <div className="text-xs text-slate-500">
        أُنجز {done} من {tasks.length}
      </div>
      {tasks.map((t) => (
        <TaskCard key={t.id} t={t} />
      ))}
    </div>
  );
}

function TaskCard({ t }: { t: Task }) {
  const [open, setOpen] = useState(false);
  const st = TASK_STATUS[t.status];
  return (
    <div className="rounded-xl border border-slate-200 p-2.5" data-testid={`task-${t.id}`} data-status={t.status}>
      <div className="flex items-start gap-2">
        <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: dept(t.dept).color }} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold leading-6">{t.title}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
            <AgentName id={t.assignee} onClick={() => controller.selectAgent(t.assignee)} />
            <span className={`rounded-full px-2 py-0.5 text-[11px] ${st.cls}`}>{st.label}</span>
            <SourceBadge source={t.source} />
          </div>
        </div>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${t.progress}%`, background: dept(t.dept).color }} />
      </div>
      {t.status === 'done' && t.output && (
        <div className="mt-2">
          <button onClick={() => setOpen((v) => !v)} className="text-xs font-semibold text-amber-700">
            {open ? 'إخفاء الناتج' : 'عرض الناتج'}
          </button>
          {open && (
            <div className="mt-1 rounded-lg bg-slate-50 p-2 text-xs leading-6">
              <div className="font-bold">{t.output.title}</div>
              <div>{t.output.summary}</div>
              {t.output.bullets && (
                <ul className="mt-1 list-inside list-disc">
                  {t.output.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function useAutoScroll(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.parentElement;
    el?.scrollTo({ top: el.scrollHeight });
  }, [dep]);
  return ref;
}

function Comms() {
  const messages = useStore((s) => s.messages);
  const ref = useAutoScroll(messages);
  const list = messages.filter((m) => m.kind !== 'system');
  return (
    <div ref={ref} className="space-y-2" data-testid="comms">
      {!list.length && <p className="text-xs text-slate-500">لا رسائل بين الموظفين بعد.</p>}
      {list.map((m) => (
        <div key={m.id} className="rounded-lg bg-slate-50 p-2 text-xs leading-6">
          <div className="flex items-center gap-1 text-slate-500">
            <span className="font-bold text-slate-800">{agent(m.from).name}</span>
            {m.to && (
              <>
                ← <span className="font-bold text-slate-800">{agent(m.to).name}</span>
              </>
            )}
            <span className="ms-auto">{fmtTime(m.at)}</span>
          </div>
          <div>
            {m.kind === 'handoff' && '📦 '}
            {(m.kind === 'assign' || m.kind === 'brief') && '📋 '}
            {m.text}
          </div>
        </div>
      ))}
    </div>
  );
}

function Log() {
  const agents = useStore((s) => s.agents);
  const entries = Object.values(agents)
    .flatMap((a) => a.log.map((l) => ({ ...l, who: a.id })))
    .sort((a, b) => a.at - b.at);
  const ref = useAutoScroll(entries.length);
  return (
    <div ref={ref} className="space-y-1" data-testid="log">
      {!entries.length && <p className="text-xs text-slate-500">السجل فارغ.</p>}
      {entries.map((e, i) => (
        <div key={i} className="flex gap-2 text-xs leading-6">
          <span className="shrink-0 text-slate-400">{fmtTime(e.at)}</span>
          <span className="shrink-0 font-bold">{agent(e.who).name.split(' ')[0]}</span>
          <span className="text-slate-700">{e.text}</span>
        </div>
      ))}
    </div>
  );
}
