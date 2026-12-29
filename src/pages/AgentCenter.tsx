import React, { useEffect, useState } from 'react';
import { Bot, Pause, Play, RotateCcw, Save, Terminal } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorState, LoadingState, PageHeader } from '../components/PageHeader';
import { AgentLogRecord, AgentRecord } from '../types';

const AVAILABLE_MODELS = ['gemini-2.5-flash', 'gpt-4o', 'claude-3-5-sonnet', 'nexus-sim-v1'];

export function AgentCenter() {
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [logs, setLogs] = useState<AgentLogRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>('coordinator');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [instructions, setInstructions] = useState('');
  const [model, setModel] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    try {
      setError(null);
      const res = await api.getAgents();
      setAgents(res.agents);
      setLogs(res.logs);
      const current = res.agents.find((a: AgentRecord) => a.id === selectedId) || res.agents[0];
      if (current) {
        setSelectedId(current.id);
        setInstructions(current.system_instructions);
        setModel(current.model);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectAgent = (agent: AgentRecord) => {
    setSelectedId(agent.id);
    setInstructions(agent.system_instructions);
    setModel(agent.model);
  };

  const handleAction = async (id: string, action: 'run' | 'pause' | 'resume' | 'retry') => {
    setBusyId(id);
    try {
      if (action === 'run') await api.runAgent(id);
      if (action === 'pause') await api.pauseAgent(id);
      if (action === 'resume') await api.resumeAgent(id);
      if (action === 'retry') await api.retryAgent(id);
      setToast(`Action "${action}" executed for ${id}.`);
      await load();
    } catch (e: any) {
      setToast(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveConfig = async () => {
    setBusyId(selectedId);
    try {
      await api.updateAgentConfig(selectedId, { model, system_instructions: instructions });
      setToast('Agent configuration saved.');
      await load();
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingState label="Loading 8 AI Agents..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const selected = agents.find((a) => a.id === selectedId) || agents[0];
  const agentLogs = logs.filter((l) => l.agent_id === selected.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Agent Center"
        subtitle="Inspect, configure, run, pause, and audit all 8 autonomous event agents."
      />

      {toast && (
        <div className="glass-card rounded-lg px-4 py-2.5 text-xs flex items-center justify-between border-cyan-500/30">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-zinc-400 hover:text-zinc-200">Close</button>
        </div>
      )}

      {/* 8 Agent Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {agents.map((agent) => {
          const isSelected = agent.id === selected.id;
          return (
            <div
              key={agent.id}
              onClick={() => selectAgent(agent)}
              className={`glass-card glass-card-interactive rounded-2xl p-4 cursor-pointer transition-all ${
                isSelected ? 'ring-2 ring-violet-500/70 border-violet-500/50' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: agent.color }}
                  >
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-semibold truncate">{agent.name}</h3>
                    <p className="text-[11px] text-zinc-500 truncate">{agent.role}</p>
                  </div>
                </div>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                    agent.status === 'paused'
                      ? 'bg-amber-500/15 text-amber-400'
                      : agent.status === 'waiting_approval'
                      ? 'bg-violet-500/15 text-violet-400'
                      : 'bg-emerald-500/15 text-emerald-400'
                  }`}
                >
                  {agent.status}
                </span>
              </div>

              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-3 line-clamp-2">{agent.description}</p>

              <div className="mt-3 pt-3 border-t border-zinc-200/70 dark:border-zinc-800 flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono text-zinc-500">{agent.model}</span>
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  {agent.status === 'paused' ? (
                    <button
                      onClick={() => handleAction(agent.id, 'resume')}
                      disabled={busyId === agent.id}
                      title="Resume Agent"
                      className="p-1.5 rounded bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                    >
                      <Play className="w-3 h-3" />
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => handleAction(agent.id, 'run')}
                        disabled={busyId === agent.id}
                        title="Run Agent"
                        className="p-1.5 rounded bg-violet-500/15 text-violet-400 hover:bg-violet-500/25"
                      >
                        <Play className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleAction(agent.id, 'pause')}
                        disabled={busyId === agent.id}
                        title="Pause Agent"
                        className="p-1.5 rounded bg-amber-500/15 text-amber-400 hover:bg-amber-500/25"
                      >
                        <Pause className="w-3 h-3" />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => handleAction(agent.id, 'retry')}
                    disabled={busyId === agent.id}
                    title="Retry Agent"
                    className="p-1.5 rounded bg-cyan-500/15 text-cyan-400 hover:bg-cyan-500/25"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Agent Inspector & Execution Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Configuration: {selected.name}</h2>
            <button
              onClick={handleSaveConfig}
              disabled={busyId === selected.id}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-violet-600 text-white hover:bg-violet-500 transition"
            >
              <Save className="w-3.5 h-3.5" /> Save Config
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">AI Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs font-mono"
            >
              {AVAILABLE_MODELS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">System Instructions</label>
            <textarea
              rows={4}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-zinc-100/70 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800">
              <div className="font-semibold text-cyan-400 mb-1.5">Read Permissions</div>
              <div className="flex flex-wrap gap-1">
                {selected.read_permissions.map((p) => (
                  <span key={p} className="px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-mono text-[10px]">
                    {p}
                  </span>
                ))}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-zinc-100/70 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800">
              <div className="font-semibold text-violet-400 mb-1.5">Write Permissions</div>
              <div className="flex flex-wrap gap-1">
                {selected.write_permissions.map((p) => (
                  <span key={p} className="px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-400 font-mono text-[10px]">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-zinc-500 mb-1.5">Automatic Activation Triggers</div>
            <div className="flex flex-wrap gap-1.5">
              {selected.triggers.map((t) => (
                <span key={t} className="px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-[11px] font-mono">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Terminal className="w-4 h-4 text-cyan-400" /> Execution Logs ({agentLogs.length})
            </h2>
          </div>

          {agentLogs.length === 0 ? (
            <div className="text-xs text-zinc-500 py-10 text-center">No execution logs yet for this agent. Click Run to execute.</div>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {agentLogs.map((l) => (
                <div key={l.id} className="p-3 rounded-lg bg-zinc-100/70 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-violet-400">{l.trigger_event}</span>
                    <span className="text-[10px] font-mono text-zinc-500">
                      {l.execution_mode === 'live_ai' ? 'LIVE AI' : 'SIMULATION'} • {l.duration_ms}ms
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-zinc-500 bg-black/20 p-2 rounded overflow-x-auto">
                    <div><span className="text-cyan-400">IN:</span> {l.input_payload}</div>
                    <div className="mt-1"><span className="text-emerald-400">OUT:</span> {l.output_payload}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
