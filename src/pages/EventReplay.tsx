import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorState, LoadingState, PageHeader } from '../components/PageHeader';
import { AgentLogRecord } from '../types';

export function EventReplay() {
  const [logs, setLogs] = useState<AgentLogRecord[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setError(null);
      const res = await api.getAgentLogs();
      setLogs(res.logs);
      setIndex(0);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!playing || logs.length === 0) return;
    const interval = setInterval(() => {
      setIndex((prev) => {
        if (prev >= logs.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, Math.max(300, 1400 / speed));
    return () => clearInterval(interval);
  }, [playing, speed, logs.length]);

  if (loading) return <LoadingState label="Loading Event Replay Timeline..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  if (logs.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title="Event Replay" subtitle="Step-by-step agent execution timeline" />
        <div className="glass-card rounded-xl p-10 text-center text-xs text-zinc-500">
          No execution steps recorded yet. Run agents or advance phases to record replay steps.
        </div>
      </div>
    );
  }

  const current = logs[index] || logs[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Event Replay"
        subtitle="Scrub through every agent trigger, shared board read/write, and handoff decision."
      />

      {/* Replay Controls */}
      <div className="glass-card rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setPlaying(false);
                setIndex(0);
              }}
              className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-800"
              title="Restart Replay"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
              className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 disabled:opacity-40"
              title="Previous Step"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPlaying(!playing)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-500"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              onClick={() => setIndex((i) => Math.min(logs.length - 1, i + 1))}
              disabled={index >= logs.length - 1}
              className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 disabled:opacity-40"
              title="Next Step"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-zinc-500">Speed:</span>
            {[0.5, 1, 2, 4].map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={`px-2.5 py-1 rounded font-mono ${
                  speed === s ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40' : 'bg-zinc-100 dark:bg-zinc-900'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <input
            type="range"
            min={0}
            max={logs.length - 1}
            value={index}
            onChange={(e) => {
              setPlaying(false);
              setIndex(Number(e.target.value));
            }}
            className="w-full accent-violet-500"
          />
          <div className="flex justify-between text-[11px] font-mono text-zinc-500">
            <span>Step {index + 1} of {logs.length}</span>
            <span>Phase {current.phase} • {new Date(current.created_at).toLocaleTimeString()}</span>
          </div>
        </div>
      </div>

      {/* Step Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-violet-400">{current.agent_name}</span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400">
              {current.execution_mode === 'live_ai' ? 'Live AI' : 'Simulation'} • {current.duration_ms}ms
            </span>
          </div>

          <div className="text-xs">
            <span className="text-zinc-500">Trigger Explanation:</span>{' '}
            <span className="font-mono text-zinc-200">{current.trigger_event}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <div className="font-semibold text-cyan-400 mb-1">Read History</div>
              {current.read_keys.map((k) => (
                <div key={k} className="font-mono text-[11px] text-zinc-400">• {k}</div>
              ))}
            </div>
            <div className="p-3 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <div className="font-semibold text-violet-400 mb-1">Write History</div>
              {current.write_keys.map((k) => (
                <div key={k} className="font-mono text-[11px] text-zinc-400">• {k}</div>
              ))}
            </div>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold">Input & Output Payloads</h3>
          <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 font-mono text-[11px] text-cyan-300 overflow-x-auto">
            <div className="text-zinc-500 mb-1">// INPUT PAYLOAD</div>
            {current.input_payload}
          </div>
          <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 font-mono text-[11px] text-emerald-300 overflow-x-auto">
            <div className="text-zinc-500 mb-1">// OUTPUT PAYLOAD</div>
            {current.output_payload}
          </div>
        </div>
      </div>
    </div>
  );
}
