import type { ReactNode } from 'react';
import { agent } from '../data/agents';
import { dept } from '../data/departments';
import { STATUS_COLOR, STATUS_LABEL, type AgentStatus, type Source } from '../sim/types';

/** the label that every result carries: "Illustrative example" or "Real result" */
export function SourceBadge({ source, className = '' }: { source: Source; className?: string }) {
  return source === 'demo' ? (
    <span data-testid="badge-demo" className={`inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ${className}`}>
      مثال توضيحي
    </span>
  ) : (
    <span data-testid="badge-live" className={`inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 ${className}`}>
      نتيجة حقيقية
    </span>
  );
}

export function StatusChip({ status }: { status: AgentStatus }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700">
      <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[status] }} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function AgentName({ id, onClick }: { id: string; onClick?: () => void }) {
  const a = agent(id);
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1 font-semibold hover:underline">
      <span className="h-2 w-2 rounded-full" style={{ background: dept(a.dept).color }} />
      {a.name}
    </button>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="flex gap-1 border-b border-slate-200 px-2" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          data-testid={`tab-${t.id}`}
          onClick={() => onChange(t.id)}
          className={`-mb-px border-b-2 px-3 py-2 text-sm ${value === t.id ? 'border-amber-500 font-bold text-slate-900' : 'border-transparent text-slate-500'}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function Markdownish({ text }: { text: string }) {
  // a very small renderer: headings, list items, quotes and bold; enough for task outputs
  return (
    <div className="space-y-1 text-sm leading-7">
      {text.split('\n').map((line, i) => {
        const bold = (s: string) => s.split(/\*\*(.+?)\*\*/g).map((part, j) => (j % 2 ? <strong key={j}>{part}</strong> : part));
        if (line.startsWith('## ')) return <h4 key={i} className="mt-2 font-bold">{line.slice(3)}</h4>;
        if (line.startsWith('> ')) return <p key={i} className="border-s-4 border-slate-300 ps-2 text-slate-500">{bold(line.slice(2))}</p>;
        if (/^(\d+\.|-) /.test(line)) return <p key={i} className="ps-3">• {bold(line.replace(/^(\d+\.|-) /, ''))}</p>;
        return line ? <p key={i}>{bold(line)}</p> : <br key={i} />;
      })}
    </div>
  );
}
