import { useEffect, useRef, useState } from 'react';
import { controller } from '../sim/controller';
import { useStore } from '../sim/store';
import { SourceBadge } from './common';

export function ChatPanel() {
  const chat = useStore((s) => s.chat);
  const run = useStore((s) => s.run);
  const [text, setText] = useState('');
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [chat]);

  const send = () => {
    if (!text.trim()) return;
    controller.sendCommand(text);
    setText('');
  };

  return (
    <section className="flex h-full min-h-0 flex-col bg-white" data-testid="chat-panel">
      <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2">
        <div className="grid h-8 w-8 place-items-center rounded-full bg-amber-100 text-sm">👩‍💼</div>
        <div>
          <div className="text-sm font-bold">سارة</div>
          <div className="text-[11px] text-slate-500">المساعدة التنفيذية</div>
        </div>
      </div>
      <div ref={list} className="scroll-thin min-h-0 flex-1 space-y-2 overflow-y-auto p-3" data-testid="chat-list">
        {chat.length === 0 && (
          <div className="rounded-lg bg-slate-50 p-3 text-xs leading-6 text-slate-600">
            اكتب أمرًا لسارة، أو اختر أحد الأوامر الجاهزة. في الوضع التجريبي يُعرض أقرب سيناريو مُعدّ مسبقًا، وكل ما يظهر مثال توضيحي.
          </div>
        )}
        {chat.map((m) => (
          <div key={m.id} className={`flex ${m.from === 'ceo' ? 'justify-start' : 'justify-end'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-6 ${
                m.from === 'ceo' ? 'rounded-ss-sm bg-slate-900 text-white' : m.from === 'sara' ? 'rounded-se-sm bg-amber-50 text-slate-900' : 'bg-slate-100 text-slate-600'
              }`}
            >
              <div className="mb-0.5 text-[11px] font-bold opacity-70">{m.from === 'ceo' ? 'عبدالرحمن' : m.from === 'sara' ? 'سارة' : 'النظام'}</div>
              {m.text}
              {m.typing && <span className="animate-pulse">▍</span>}
              {m.from === 'sara' && (
                <div className="mt-1">
                  <SourceBadge source={m.source} />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      {run === 'idle' && (
        <div className="flex flex-wrap gap-1 px-3 pb-2">
          {controller.scenarios.map((s) => (
            <button key={s.id} data-testid={`suggest-${s.id}`} onClick={() => controller.startScenario(s.id)} className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs">
              ▶ {s.title}
            </button>
          ))}
        </div>
      )}
      <form
        className="flex gap-2 border-t border-slate-200 p-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          data-testid="chat-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="اكتب أمرًا لسارة…"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
        />
        <button data-testid="chat-send" className="rounded-lg bg-slate-900 px-3 text-sm font-bold text-white">
          إرسال
        </button>
      </form>
    </section>
  );
}
