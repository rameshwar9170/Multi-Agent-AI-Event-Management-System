import React, { useEffect, useRef } from 'react';
import { Terminal } from 'lucide-react';

export interface TerminalLine {
  id: string;
  timestamp: string;
  agent: string;
  type: 'thinking' | 'handoff' | 'disruption' | 'verified' | 'info';
  mode: 'SIMULATED' | 'LIVE AI';
  message: string;
}

export function LiveTerminal({ lines, isRunning }: { lines: TerminalLine[]; isRunning: boolean }) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines.length]);

  return (
    <div className="rounded-2xl bg-[#0A0A0E] border border-zinc-800/90 overflow-hidden shadow-xl flex flex-col h-[310px]">
      <div className="px-4 py-2.5 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1.5 ml-2">
            <Terminal className="w-3.5 h-3.5 text-cyan-400" />
            nexus-agent-runtime.log
          </span>
        </div>
        <span
          className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
            isRunning ? 'bg-violet-500/20 text-violet-300 animate-pulse' : 'bg-zinc-800 text-zinc-400'
          }`}
        >
          {isRunning ? 'EXECUTING WORKFLOW' : 'READY'}
        </span>
      </div>

      <div className="flex-1 p-3.5 overflow-y-auto font-mono text-[11px] space-y-1.5">
        {lines.length === 0 ? (
          <div className="text-zinc-500 py-8 text-center">
            Click &ldquo;Run AI Event Simulation&rdquo; to stream live agent execution, handoffs, and Quality Checker audits.
          </div>
        ) : (
          lines.map((line) => (
            <div key={line.id} className="flex items-start gap-2 leading-relaxed">
              <span className="text-zinc-600 shrink-0">{line.timestamp}</span>
              <span
                className={`px-1.5 py-0.2 rounded text-[9px] shrink-0 ${
                  line.mode === 'LIVE AI'
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                }`}
              >
                {line.mode}
              </span>
              <span
                className={`font-semibold shrink-0 ${
                  line.type === 'disruption'
                    ? 'text-amber-400'
                    : line.type === 'verified'
                    ? 'text-emerald-400'
                    : line.type === 'handoff'
                    ? 'text-cyan-400'
                    : 'text-violet-400'
                }`}
              >
                [{line.agent}]
              </span>
              <span className="text-zinc-200 break-words">{line.message}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
