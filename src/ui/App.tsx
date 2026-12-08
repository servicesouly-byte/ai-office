import { useEffect, useState, type ReactNode } from 'react';
import { controller } from '../sim/controller';
import { store, useStore } from '../sim/store';
import { AgentWindow } from './AgentWindow';
import { ApprovalCard } from './ApprovalCard';
import { ChatPanel } from './ChatPanel';
import { Caption, RecordingControls } from './Recording';
import { ReportView } from './ReportView';
import { Scene, activeRenderer } from './Scene';
import { TasksPanel } from './TasksPanel';
import { TopBar } from './TopBar';
import { SourceBadge } from './common';

type MobilePanel = 'chat' | 'tasks' | null;

export function App() {
  const recording = useStore((s) => s.ui.recording);
  const mode = useStore((s) => s.mode);
  const [mobile, setMobile] = useState<MobilePanel>(null);
  useShortcuts();

  return (
    <div className="flex h-full flex-col overflow-hidden bg-slate-100" data-testid="app">
      {!recording && <TopBar />}
      <main className="relative flex min-h-0 flex-1">
        {!recording && (
          <aside className="hidden w-80 shrink-0 border-e border-slate-200 lg:block">
            <ChatPanel />
          </aside>
        )}
        <SceneFrame recording={recording}>
          <Scene />
          {!recording && (
            <div className="pointer-events-none absolute start-2 top-2 z-10">
              <SourceBadge source={mode} className="shadow" />
            </div>
          )}
          <Caption />
          <ApprovalCard />
          {!recording && <AgentWindow />}
          <ReportView />
        </SceneFrame>
        {!recording && (
          <aside className="hidden w-80 shrink-0 border-s border-slate-200 lg:block">
            <TasksPanel />
          </aside>
        )}
        {!recording && mobile && (
          <div className="absolute inset-x-0 bottom-12 z-40 h-[58%] overflow-hidden rounded-t-2xl shadow-2xl lg:hidden" data-testid="mobile-drawer">
            {mobile === 'chat' ? <ChatPanel /> : <TasksPanel />}
          </div>
        )}
      </main>
      {!recording && (
        <nav className="grid h-12 shrink-0 grid-cols-2 border-t border-slate-200 bg-white text-sm lg:hidden">
          {(['chat', 'tasks'] as const).map((p) => (
            <button key={p} data-testid={`mobile-${p}`} onClick={() => setMobile((m) => (m === p ? null : p))} className={mobile === p ? 'font-bold text-amber-700' : 'text-slate-600'}>
              {p === 'chat' ? '💬 المحادثة' : '📋 المهام والسجل'}
            </button>
          ))}
        </nav>
      )}
      {recording && <RecordingControls />}
    </div>
  );
}

function SceneFrame({ recording, children }: { recording: boolean; children: ReactNode }) {
  const aspect = useStore((s) => s.ui.aspect);
  const [w, h] = aspect === '16:9' ? [16, 9] : [9, 16];
  return (
    <div className={recording ? 'fixed inset-0 z-50 grid place-items-center bg-black' : 'relative min-w-0 flex-1'} data-testid="scene-frame">
      <div
        className="relative overflow-hidden"
        data-testid="frame"
        style={
          recording
            ? { width: `min(100vw, calc(100vh * ${w} / ${h}))`, height: `min(100vh, calc(100vw * ${h} / ${w}))` }
            : { width: '100%', height: '100%' }
        }
      >
        {children}
      </div>
    </div>
  );
}

function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      const ui = store.get().ui;
      const k = e.key.toLowerCase();
      if (e.code === 'Space') {
        e.preventDefault();
        controller.togglePlay();
      } else if (k === 'r' || e.code === 'KeyR') controller.setRecording(!ui.recording);
      else if (k === 'escape') {
        if (ui.recording) controller.setRecording(false);
        else if (ui.showReport) controller.showReport(false);
        else controller.selectAgent(undefined);
      } else if (e.code === 'KeyF') controller.setAspect(ui.aspect === '16:9' ? '9:16' : '16:9');
      else if (e.code === 'KeyA') controller.setAutoApprove(!ui.autoApprove);
      else if (e.code === 'KeyH') activeRenderer?.home();
      else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) controller.setSpeed([1, 2, 4, 8][Number(e.code.slice(5)) - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
