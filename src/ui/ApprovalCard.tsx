import { agent } from '../data/agents';
import { controller } from '../sim/controller';
import { useStore } from '../sim/store';
import { SourceBadge } from './common';

export function ApprovalCard() {
  const pending = useStore((s) => s.approvals.find((a) => a.status === 'pending'));
  const auto = useStore((s) => s.ui.autoApprove);
  if (!pending) return null;
  return (
    <div className="absolute inset-x-0 bottom-16 z-40 flex justify-center px-3" data-testid="approval-card">
      <div className="w-full max-w-md rounded-2xl border-2 border-orange-400 bg-white p-4 shadow-2xl">
        <div className="mb-1 flex items-center gap-2">
          <span className="text-lg">🖊️</span>
          <span className="text-xs font-semibold text-orange-700">طلب موافقة من {agent(pending.by).name}</span>
          <SourceBadge source={pending.source} className="ms-auto" />
        </div>
        <h3 className="font-bold">{pending.title}</h3>
        <p className="mt-1 text-sm leading-6 text-slate-600">{pending.details}</p>
        {auto ? (
          <p className="mt-3 text-xs text-slate-500">الموافقة التلقائية مفعّلة…</p>
        ) : (
          <div className="mt-3 flex gap-2">
            <button data-testid="approve" onClick={() => controller.approve()} className="flex-1 rounded-xl bg-emerald-600 py-2 font-bold text-white">
              موافقة
            </button>
            <button data-testid="reject" onClick={() => controller.reject()} className="flex-1 rounded-xl bg-slate-200 py-2 font-bold text-slate-800">
              رفض
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
