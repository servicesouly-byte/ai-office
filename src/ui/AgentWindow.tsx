import { useState } from 'react';
import { agent } from '../data/agents';
import { dept } from '../data/departments';
import { controller } from '../sim/controller';
import { useStore } from '../sim/store';
import { AgentName, Markdownish, SourceBadge, StatusChip, Tabs, fmtTime } from './common';

type Tab = 'role' | 'tasks' | 'log' | 'results' | 'dm';

/** the window of one employee: role, tasks, work log, results, direct messages */
export function AgentWindow() {
  const id = useStore((s) => s.selected);
  if (!id) return null;
  return <AgentWindowInner key={id} id={id} />;
}

function AgentWindowInner({ id }: { id: string }) {
  const [tab, setTab] = useState<Tab>('role');
  const a = agent(id);
  const d = dept(a.dept);
  const st = useStore((s) => s.agents[id]);
  const tasks = useStore((s) => s.tasks);
  const messages = useStore((s) => s.messages);
  const mine = tasks.filter((t) => t.assignee === id);
  const results = mine.filter((t) => t.status === 'done' && t.output);
  const msgs = messages.filter((m) => m.from === id || m.to === id);

  return (
    <div
      className="absolute inset-x-2 bottom-2 z-30 flex max-h-[70%] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl lg:inset-x-auto lg:end-3 lg:top-3 lg:bottom-auto lg:w-96 lg:max-h-[calc(100%-1.5rem)]"
      data-testid="agent-window"
    >
      <div className="flex items-start gap-3 p-3" style={{ borderTop: `4px solid ${d.color}` }}>
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-lg font-black text-white" style={{ background: d.color }}>
          {a.name[0]}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-bold" data-testid="agent-window-name">{a.name}</div>
          <div className="text-xs text-slate-500">{a.title}</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {st && <StatusChip status={st.status} />}
            <span className="rounded-full px-2 py-0.5 text-[11px] text-white" style={{ background: d.color }}>{d.name}</span>
          </div>
        </div>
        <button onClick={() => controller.selectAgent(undefined)} aria-label="إغلاق" data-testid="agent-window-close" className="text-slate-400">
          ✕
        </button>
      </div>
      <Tabs
        tabs={[
          { id: 'role', label: 'الدور' },
          { id: 'tasks', label: `المهام (${mine.length})` },
          { id: 'log', label: 'سجل العمل' },
          { id: 'results', label: 'النتائج' },
          { id: 'dm', label: 'الرسائل' },
        ]}
        value={tab}
        onChange={setTab}
      />
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-3 text-sm">
        {tab === 'role' && (
          <div className="space-y-3">
            <p className="leading-7">{a.role}</p>
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-500">المهارات</div>
              <div className="flex flex-wrap gap-1">
                {a.skills.map((s) => (
                  <span key={s} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{s}</span>
                ))}
              </div>
            </div>
            {a.kind === 'human' && <p className="text-xs text-slate-500">هذه الشخصية تمثلك أنت: تكتب الأوامر وتُعرض عليك الموافقات، ولا يحركها نموذج ذكاء اصطناعي.</p>}
            {st?.task && (
              <div className="text-xs text-slate-600">
                يعمل الآن على: <b>{tasks.find((t) => t.id === st.task)?.title}</b> ({st.progress}%)
              </div>
            )}
          </div>
        )}
        {tab === 'tasks' && (
          <div className="space-y-2">
            {!mine.length && <p className="text-xs text-slate-500">لا مهام لهذا الموظف الآن.</p>}
            {mine.map((t) => (
              <div key={t.id} className="rounded-lg border border-slate-200 p-2">
                <div className="font-semibold">{t.title}</div>
                <div className="text-xs text-slate-500">{t.detail}</div>
                <div className="mt-1 flex items-center gap-2 text-xs">
                  <span>كلّفه: {agent(t.assignedBy).name}</span>
                  <span className="ms-auto">{t.progress}%</span>
                </div>
              </div>
            ))}
          </div>
        )}
        {tab === 'log' && (
          <div className="space-y-1" data-testid="agent-log">
            {!st?.log.length && <p className="text-xs text-slate-500">لا شيء في السجل بعد.</p>}
            {st?.log.map((l, i) => (
              <div key={i} className="flex gap-2 text-xs leading-6">
                <span className="shrink-0 text-slate-400">{fmtTime(l.at)}</span>
                <span>{l.text}</span>
              </div>
            ))}
          </div>
        )}
        {tab === 'results' && (
          <div className="space-y-3">
            {!results.length && <p className="text-xs text-slate-500">لا نتائج منجزة بعد. لا يُعرض عمل على أنه منجز قبل أن ينتهي.</p>}
            {results.map((t) => (
              <div key={t.id} className="rounded-lg bg-slate-50 p-2">
                <div className="flex items-center gap-2">
                  <b>{t.output!.title}</b>
                  <SourceBadge source={t.source} className="ms-auto" />
                </div>
                <p className="text-xs text-slate-600">{t.output!.summary}</p>
                {t.output!.content && <Markdownish text={t.output!.content} />}
              </div>
            ))}
          </div>
        )}
        {tab === 'dm' && (
          <div className="space-y-2">
            {msgs.map((m) => (
              <div key={m.id} className="rounded-lg bg-slate-50 p-2 text-xs leading-6">
                <AgentName id={m.from} /> {m.to && <>← {agent(m.to).name}</>}
                <div>{m.text}</div>
              </div>
            ))}
            <div className="rounded-lg border border-dashed border-slate-300 p-2 text-xs text-slate-500">
              الرسائل المباشرة مع الموظف تعمل في الوضع الحي، وتُبنى في المرحلة الثانية.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
