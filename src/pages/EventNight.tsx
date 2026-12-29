import React, { useEffect, useState } from 'react';
import { Activity, AlertCircle, CheckCircle2, Clock, Download, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorState, LoadingState, PageHeader } from '../components/PageHeader';
import { EventIssue, ScheduleItem } from '../types';

export function EventNight() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [issueTitle, setIssueTitle] = useState('');
  const [severity, setSeverity] = useState('medium');
  const [assignedAgent, setAssignedAgent] = useState('venue');

  const load = async () => {
    try {
      setError(null);
      const res = await api.getEventNight();
      setData(res);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueTitle.trim()) return;
    await api.createIssue({ title: issueTitle, severity, assigned_agent: assignedAgent });
    setIssueTitle('');
    await load();
  };

  const handleResolveIssue = async (id: string) => {
    await api.updateIssue(id, { status: 'resolved', resolution: 'Mitigated via Shared Board coordination' });
    await load();
  };

  const handleScheduleStatus = async (id: string, status: string) => {
    await api.updateScheduleItem(id, status);
    await load();
  };

  if (loading) return <LoadingState label="Loading Event Night Command..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { schedule, issues, totalAttendees, checkedIn, logs, venueRoom, currentPhase } = data;
  const attendancePct = totalAttendees > 0 ? Math.round((checkedIn / totalAttendees) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Event Night Operations"
        subtitle={`Live Summit Control • ${venueRoom} • Phase ${currentPhase} of 4`}
        actions={
          <a
            href="/api/export/report"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-violet-600 to-cyan-600 text-white hover:opacity-90 transition"
          >
            <Download className="w-4 h-4" /> Download Completion Report
          </a>
        }
      />

      {/* Live Attendance KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-xl p-4">
          <div className="text-xs text-zinc-500">Live Attendance</div>
          <div className="text-2xl font-bold font-mono mt-1 text-emerald-400">
            {checkedIn} <span className="text-xs text-zinc-500">/ {totalAttendees} ({attendancePct}%)</span>
          </div>
        </div>
        <div className="glass-card rounded-xl p-4">
          <div className="text-xs text-zinc-500">Active Schedule Sessions</div>
          <div className="text-2xl font-bold font-mono mt-1">{schedule.length}</div>
        </div>
        <div className="glass-card rounded-xl p-4">
          <div className="text-xs text-zinc-500">Open Live Issues</div>
          <div className="text-2xl font-bold font-mono mt-1 text-amber-400">
            {issues.filter((i: EventIssue) => i.status !== 'resolved').length}
          </div>
        </div>
      </div>

      {/* Schedule & Issues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" /> Event Schedule
          </h3>
          <div className="space-y-2">
            {schedule.map((item: ScheduleItem) => (
              <div key={item.id} className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-violet-400">{item.time} • {item.room}</div>
                  <div className="text-xs font-semibold truncate">{item.title}</div>
                  <div className="text-[11px] text-zinc-500 truncate">{item.speaker}</div>
                </div>
                <select
                  value={item.status}
                  onChange={(e) => handleScheduleStatus(item.id, e.target.value)}
                  className="bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded px-2 py-1 text-[11px]"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="live">Live</option>
                  <option value="completed">Completed</option>
                  <option value="delayed">Delayed</option>
                </select>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400" /> Live Issue Tracker
          </h3>
          <form onSubmit={handleAddIssue} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={issueTitle}
              onChange={(e) => setIssueTitle(e.target.value)}
              placeholder="Report live issue (e.g. Mic 2 battery low)..."
              className="flex-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs"
            />
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2 py-2 text-xs"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <select
              value={assignedAgent}
              onChange={(e) => setAssignedAgent(e.target.value)}
              className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2 py-2 text-xs"
            >
              <option value="venue">Venue</option>
              <option value="catering">Catering</option>
              <option value="registration">Registration</option>
              <option value="coordinator">Coordinator</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-500"
            >
              <Plus className="w-3.5 h-3.5" /> Log
            </button>
          </form>

          {issues.length === 0 ? (
            <div className="text-xs text-zinc-500 py-8 text-center">No live issues logged yet. Operations running smoothly.</div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {issues.map((iss: EventIssue) => (
                <div key={iss.id} className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-medium">{iss.title}</div>
                    <div className="text-[11px] text-zinc-500">
                      Severity: {iss.severity} • Agent: {iss.assigned_agent}
                    </div>
                  </div>
                  {iss.status === 'resolved' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                    </span>
                  ) : (
                    <button
                      onClick={() => handleResolveIssue(iss.id)}
                      className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 text-[11px]"
                    >
                      Resolve
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Agent Activity */}
      <div className="glass-card rounded-xl p-4">
        <h3 className="text-sm font-semibold flex items-center gap-2 mb-3">
          <Activity className="w-4 h-4 text-violet-400" /> Recent Agent Activity
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {logs.slice(0, 6).map((l: any) => (
            <div key={l.id} className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 text-xs">
              <span className="font-semibold text-violet-400">{l.agent_name}</span>{' '}
              <span className="text-zinc-500 font-mono text-[10px]">({l.trigger_event})</span>
              <div className="text-[11px] text-zinc-400 mt-1 truncate">{l.output_payload}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
