import React from 'react';
import { AlertTriangle, CheckCircle2, Circle, Loader2 } from 'lucide-react';

export interface TimelineStep {
  stepIndex: number;
  id: string;
  title: string;
  agentId: string;
  phaseLabel: string;
  isDisruption?: boolean;
}

export function SimulationTimeline({
  steps,
  currentStepIndex,
  completedSteps,
  isRunning,
}: {
  steps: TimelineStep[];
  currentStepIndex: number | null;
  completedSteps: number[];
  isRunning: boolean;
}) {
  return (
    <div className="glass-card rounded-2xl p-4 flex flex-col h-[310px]">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Interactive Simulation Timeline
        </h3>
        <span className="text-[11px] font-mono text-violet-400">
          {completedSteps.length} / {steps.length} steps
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden mb-3">
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 transition-all duration-300"
          style={{ width: `${steps.length > 0 ? Math.round((completedSteps.length / steps.length) * 100) : 0}%` }}
        />
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {steps.map((s) => {
          const isDone = completedSteps.includes(s.stepIndex);
          const isActive = isRunning && currentStepIndex === s.stepIndex;

          return (
            <div
              key={s.id}
              className={`p-2.5 rounded-xl border text-xs transition-all flex items-start gap-2.5 ${
                isActive
                  ? 'bg-violet-500/15 border-violet-500/50 shadow-sm'
                  : s.isDisruption && isDone
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : isDone
                  ? 'bg-emerald-500/5 border-emerald-500/25'
                  : 'bg-zinc-100/50 dark:bg-zinc-900/50 border-zinc-200/70 dark:border-zinc-800/70 opacity-75'
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {isActive ? (
                  <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />
                ) : s.isDisruption && isDone ? (
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                ) : isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Circle className="w-4 h-4 text-zinc-500" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-cyan-400">{s.phaseLabel}</span>
                  <span className="text-[10px] font-mono text-zinc-500">#{s.stepIndex + 1}</span>
                </div>
                <div className="font-medium text-zinc-900 dark:text-zinc-100 leading-snug mt-0.5">
                  {s.title}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
