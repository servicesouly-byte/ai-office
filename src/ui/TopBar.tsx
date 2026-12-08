import { useState } from 'react';
import { controller } from '../sim/controller';
import { useStore } from '../sim/store';
import { SourceBadge } from './common';
import { Settings } from './Settings';

export const SPEEDS = [1, 2, 4, 8];

export function TopBar() {
  const mode = useStore((s) => s.mode);
  const run = useStore((s) => s.run);
  const speed = useStore((s) => s.speed);
  const scenario = useStore((s) => s.scenario);
  const hasReport = useStore((s) => !!s.report);
  const [settings, setSettings] = useState(false);

  return (
    <header className="relative z-20 flex flex-wrap items-center gap-2 bg-slate-900 px-3 py-2 text-white" data-testid="topbar">
      <div className="flex items-center gap-2">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-amber-500 font-black text-slate-900">س</div>
        <div className="leading-tight">
          <div className="text-sm font-bold">سولي للخدمات</div>
          <div className="hidden text-[11px] text-slate-400 sm:block">المكتب الافتراضي</div>
        </div>
      </div>

      <div className="ms-2 flex overflow-hidden rounded-lg border border-slate-700 text-xs" role="group" aria-label="الوضع">
        <button data-testid="mode-demo" onClick={() => controller.setMode('demo')} className={`px-2.5 py-1.5 ${mode === 'demo' ? 'bg-amber-500 font-bold text-slate-900' : 'text-slate-300'}`}>
          تجريبي
        </button>
        <button data-testid="mode-live" onClick={() => controller.setMode('live')} className={`px-2.5 py-1.5 ${mode === 'live' ? 'bg-emerald-500 font-bold text-slate-900' : 'text-slate-300'}`}>
          حي
        </button>
      </div>
      <SourceBadge source={mode} className="hidden sm:inline-block" />

      <select
        data-testid="scenario-select"
        value={scenario ?? controller.scenarios[0].id}
        onChange={(e) => controller.startScenario(e.target.value)}
        className="max-w-36 rounded-lg sm:max-w-44 border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs"
        aria-label="السيناريو"
      >
        {controller.scenarios.map((s) => (
          <option key={s.id} value={s.id}>
            {s.title}
          </option>
        ))}
      </select>

      <div className="ms-auto flex items-center gap-1.5">
        <button
          data-testid="play"
          onClick={() => controller.togglePlay()}
          className="rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-bold text-slate-900"
          aria-label={run === 'running' ? 'إيقاف مؤقت' : 'تشغيل'}
        >
          {run === 'running' ? '⏸ إيقاف' : run === 'paused' ? '▶ متابعة' : '▶ تشغيل'}
        </button>
        <div className="flex overflow-hidden rounded-lg border border-slate-700 text-xs" role="group" aria-label="السرعة">
          {SPEEDS.map((sp) => (
            <button key={sp} data-testid={`speed-${sp}`} onClick={() => controller.setSpeed(sp)} className={`px-2 py-1.5 ${speed === sp ? 'bg-slate-200 font-bold text-slate-900' : 'text-slate-300'}`}>
              {sp}×
            </button>
          ))}
        </div>
        {hasReport && (
          <button data-testid="open-report" onClick={() => controller.showReport(true)} className="rounded-lg border border-slate-600 px-2 py-1.5 text-xs">
            📄 التقرير
          </button>
        )}
        <button data-testid="recording-on" onClick={() => controller.setRecording(true)} className="rounded-lg border border-red-400 px-2 py-1.5 text-xs text-red-300" title="وضع التصوير (R)">
          ⏺ تصوير
        </button>
        <button data-testid="settings" onClick={() => setSettings((v) => !v)} className="rounded-lg border border-slate-600 px-2 py-1.5 text-xs" aria-label="الإعدادات">
          ⚙
        </button>
      </div>
      {settings && <Settings onClose={() => setSettings(false)} />}
    </header>
  );
}
