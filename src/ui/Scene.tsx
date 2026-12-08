import { useEffect, useRef, useState } from 'react';
import { AGENTS, agent } from '../data/agents';
import { ZONES } from '../data/layout';
import { OfficeRenderer } from '../engine/render';
import { overlay } from '../engine/overlay';
import { world } from '../sim/controller';
import { useStore } from '../sim/store';
import { STATUS_LABEL } from '../sim/types';

export let activeRenderer: OfficeRenderer | null = null;

export function Scene() {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const r = new OfficeRenderer(ref.current);
    activeRenderer = r;
    if (r.webglError) setError(r.webglError);
    r.start();
    return () => {
      r.dispose();
      if (activeRenderer === r) activeRenderer = null;
    };
  }, []);

  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden" data-testid="scene">
      {error && (
        <div className="absolute inset-x-4 top-4 rounded-lg bg-red-50 p-3 text-sm text-red-800" data-testid="webgl-error">
          تعذّر تشغيل الرسم ثلاثي الأبعاد على هذا الجهاز. المحاكاة تعمل، لكن المشهد لا يظهر.
        </div>
      )}
      <div className="pointer-events-none absolute inset-0">
        {ZONES.map((z) => (
          <ZoneLabel key={z.id} id={z.id} />
        ))}
        {AGENTS.map((a) => (
          <AgentTag key={a.id} id={a.id} />
        ))}
      </div>
    </div>
  );
}

/** room labels are placed in this order; earlier ones keep their place when labels meet */
const LABEL_ORDER = ['exec', 'hall', 'civil', 'docs', 'general', 'clients', 'meeting', 'lounge'];

function ZoneLabel({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const z = ZONES.find((x) => x.id === id)!;
  useEffect(() => {
    if (!ref.current) return;
    // the hall label sits by the assistant's desk, the others at the north edge of their room
    const at = id === 'hall' ? { x: z.rect.x + z.rect.w / 2 + 2.6, z: z.rect.z + 0.9 } : { x: z.rect.x + z.rect.w / 2, z: z.rect.z + 0.2 };
    return overlay.register(`zone:${id}`, ref.current, () => ({ x: at.x, y: 1.4, z: at.z }), {
      group: 'zone',
      priority: LABEL_ORDER.indexOf(id),
    });
  }, [id, z]);
  return (
    <div ref={ref} className="anchor" data-testid={`zone-${id}`}>
      <div className="inner">
        <span className="whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-bold text-white shadow sm:px-2 sm:text-[11px]" style={{ background: z.color }}>
          <span className="hidden sm:inline">{z.label}</span>
          <span className="sm:hidden">{z.short}</span>
        </span>
      </div>
    </div>
  );
}

function AgentTag({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const bubble = useStore((s) => s.agents[id]?.bubble);
  const selected = useStore((s) => s.selected === id);
  const status = useStore((s) => s.agents[id]?.status);
  useEffect(() => {
    if (!ref.current) return;
    return overlay.register(`agent:${id}`, ref.current, () => {
      const c = world.get(id);
      return { x: c.pos.x, y: c.seated ? 1.75 : 1.85, z: c.pos.z };
    });
  }, [id]);
  const a = agent(id);
  return (
    <div ref={ref} className="anchor" data-testid={`tag-${id}`}>
      <div className="inner flex flex-col items-center">
        {bubble && (
          <div className="bubble" data-testid={`bubble-${id}`}>
            <span className="font-bold text-slate-500">{a.name.split(' ')[0]}: </span>
            {bubble.text}
          </div>
        )}
        {selected && !bubble && (
          <div className="mb-1 whitespace-nowrap rounded-md bg-slate-900/85 px-2 py-0.5 text-[11px] text-white">
            {a.name} · {status ? STATUS_LABEL[status] : ''}
          </div>
        )}
      </div>
    </div>
  );
}
