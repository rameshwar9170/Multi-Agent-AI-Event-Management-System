import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, History, Plus, ShieldAlert, X } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorState, LoadingState, PageHeader } from '../components/PageHeader';
import { BoardTask, BoardVersion, EventState } from '../types';

const COLUMNS: Array<{ id: BoardTask['status']; label: string }> = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'awaiting_approval', label: 'Human Approval Gate' },
  { id: 'verified', label: 'Verified & Done' },
];

export function SharedBoard() {
  const [tasks, setTasks] = useState<BoardTask[]>([]);
  const [versions, setVersions] = useState<BoardVersion[]>([]);
  const [eventState, setEventState] = useState<EventState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showVersions, setShowVersions] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAgent, setNewAgent] = useState('coordinator');

  const load = async () => {
    try {
      setError(null);
      const res = await api.getBoard();
      setTasks(res.tasks);
      setVersions(res.versions);
      setEventState(res.eventState);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await api.createTask({
      title: newTitle,
      assigned_agent: newAgent,
      phase: eventState?.current_phase || 1,
      requires_approval: true,
    });
    setNewTitle('');
    await load();
  };

  const handleApproval = async (id: string, action: 'approve' | 'reject') => {
    await api.updateTask(id, { approval_action: action });
    await load();
  };

  const handleStatusChange = async (id: string, status: string) => {
    await api.updateTask(id, { status });
    await load();
  };

  const handleResolveConflict = async (id: string) => {
    await api.resolveConflict(id);
    await load();
  };

  if (loading) return <LoadingState label="Loading Shared Event Board..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const unresolvedConflicts = (eventState?.conflicts || []).filter((c) => !c.resolved);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shared Event Board"
        subtitle={`Version-controlled centralized state (v${eventState?.version}) • Dependency & Approval Engine`}
        actions={
          <button
            onClick={() => setShowVersions(!showVersions)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition"
          >
            <History className="w-4 h-4 text-violet-400" />
            Version History ({versions.length})
          </button>
        }
      />

      {/* Active Conflicts Banner */}
      {unresolvedConflicts.length > 0 && (
        <div className="glass-card rounded-xl p-4 border-red-500/40 bg-red-500/5 space-y-2">
          <div className="text-xs font-semibold text-red-400 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" /> Conflict Detection ({unresolvedConflicts.length} active)
          </div>
          {unresolvedConflicts.map((c) => (
            <div key={c.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-black/20 p-2.5 rounded-lg">
              <div>
                <span className="font-semibold text-red-300">[{c.detected_by}]</span> {c.message}
              </div>
              <button
                onClick={() => handleResolveConflict(c.id)}
                className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 font-medium shrink-0"
              >
                Mark Resolved
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Quick Add Task */}
      <form onSubmit={handleAddTask} className="glass-card rounded-xl p-3 flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Delegate a new task to an AI agent (includes human approval gate)..."
          className="flex-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs"
        />
        <select
          value={newAgent}
          onChange={(e) => setNewAgent(e.target.value)}
          className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs"
        >
          <option value="coordinator">Coordinator</option>
          <option value="venue">Venue</option>
          <option value="marketing">Marketing</option>
          <option value="registration">Registration</option>
          <option value="catering">Catering</option>
          <option value="budget">Budget</option>
          <option value="followup">Follow-up</option>
          <option value="quality">Quality Checker</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-violet-600 text-white hover:bg-violet-500 transition"
        >
          <Plus className="w-3.5 h-3.5" /> Delegate Task
        </button>
      </form>

      {/* Version History Panel */}
      {showVersions && (
        <div className="glass-card rounded-xl p-4 space-y-2 max-h-64 overflow-y-auto">
          <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Shared Board Version Log</h3>
          {versions.map((v) => (
            <div key={v.id} className="text-xs p-2.5 rounded-lg bg-zinc-100/70 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 flex items-start justify-between gap-3">
              <div>
                <span className="font-mono font-bold text-violet-400 mr-2">v{v.version}</span>
                <span className="font-medium text-cyan-400 mr-2">{v.author_agent}</span>
                <span className="text-zinc-600 dark:text-zinc-300">{v.summary}</span>
              </div>
              <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                {new Date(v.created_at).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          return (
            <div key={col.id} className="glass-card rounded-xl p-3 flex flex-col min-h-[380px]">
              <div className="flex items-center justify-between mb-3 px-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {col.label}
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800">
                  {colTasks.length}
                </span>
              </div>

              <div className="space-y-2.5 flex-1">
                {colTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold leading-snug">{t.title}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-400 shrink-0">
                        P{t.phase}
                      </span>
                    </div>
                    {t.description && <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{t.description}</p>}

                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span>Agent: <strong className="text-cyan-400">{t.assigned_agent}</strong></span>
                      {t.depends_on.length > 0 && (
                        <span className="font-mono text-[10px]">Deps: {t.depends_on.join(', ')}</span>
                      )}
                    </div>

                    {t.requires_approval && t.approval_status === 'pending' && (
                      <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                        <div className="text-[10px] text-amber-400 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>{t.approval_reason || 'Human approval required'}</span>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleApproval(t.id, 'approve')}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 text-[11px] font-medium"
                          >
                            <Check className="w-3 h-3" /> Approve
                          </button>
                          <button
                            onClick={() => handleApproval(t.id, 'reject')}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-1 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30 text-[11px] font-medium"
                          >
                            <X className="w-3 h-3" /> Reject
                          </button>
                        </div>
                      </div>
                    )}

                    {t.approval_status !== 'pending' && (
                      <select
                        value={t.status}
                        onChange={(e) => handleStatusChange(t.id, e.target.value)}
                        className="w-full mt-1 bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded px-2 py-1 text-[11px]"
                      >
                        {COLUMNS.map((c) => (
                          <option key={c.id} value={c.id}>{c.label}</option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
