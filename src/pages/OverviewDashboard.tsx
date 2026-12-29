import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Maximize2,
  Minimize2,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import { ErrorState, LoadingState, PageHeader } from '../components/PageHeader';
import { NavPageId } from '../components/Layout';
import { AINetworkViz } from '../components/AINetworkViz';
import { LiveTerminal, TerminalLine } from '../components/LiveTerminal';
import { SimulationTimeline, TimelineStep } from '../components/SimulationTimeline';
import { ConfettiCelebration } from '../components/ConfettiCelebration';
import { AnimatedNumber } from '../components/AnimatedNumber';

const PHASE_LABELS: Record<number, { title: string; timing: string }> = {
  1: { title: 'Phase 1: Planning & Launch', timing: '3 Weeks Before Event' },
  2: { title: 'Phase 2: Final Prep & Surge', timing: '5 Days Before Event' },
  3: { title: 'Phase 3: Summit Day Ops', timing: 'Event Day (Mar 20, 2027)' },
  4: { title: 'Phase 4: Post-Event Follow-up', timing: 'Thank-You & Report' },
};

export function OverviewDashboard({
  onNavigate,
  autoPlayDemo = false,
  onDemoStarted,
}: {
  onNavigate: (p: NavPageId) => void;
  autoPlayDemo?: boolean;
  onDemoStarted?: () => void;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [liveAI, setLiveAI] = useState(false);

  // Interactive Simulation Sequence State
  const [sequenceSteps, setSequenceSteps] = useState<TimelineStep[]>([]);
  const [isSimRunning, setIsSimRunning] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const [activeHandoffTargets, setActiveHandoffTargets] = useState<string[]>([]);
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([]);
  const [showConfetti, setShowConfetti] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);

  const load = async () => {
    try {
      setError(null);
      const [ov, seq, health] = await Promise.all([
        api.getOverview(),
        api.getSimulationSequence(),
        api.getHealth(),
      ]);
      setData(ov);
      setSequenceSteps(seq.steps);
      setLiveAI(health.liveAI);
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
    if (autoPlayDemo && !loading && sequenceSteps.length > 0 && !isSimRunning) {
      setPresentationMode(true);
      onDemoStarted?.();
      handleRunFullSimulation();
    }
  }, [autoPlayDemo, loading, sequenceSteps.length]);

  const appendTerminal = (line: Omit<TerminalLine, 'id' | 'timestamp'>) => {
    setTerminalLines((prev) => [
      ...prev,
      {
        ...line,
        id: `${Date.now()}-${Math.random()}`,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour12: false }),
      },
    ]);
  };

  const handleRunFullSimulation = async () => {
    if (isSimRunning || sequenceSteps.length === 0) return;
    setIsSimRunning(true);
    setShowConfetti(false);
    setCompletedSteps([]);
    setTerminalLines([]);
    setActionMsg('Running full 9-stage AI Event Simulation...');

    const modeLabel = liveAI ? 'LIVE AI' : 'SIMULATED';

    try {
      for (let i = 0; i < sequenceSteps.length; i++) {
        const step = sequenceSteps[i] as any;
        setActiveStepIdx(i);
        setActiveAgentId(step.agentId);
        setActiveHandoffTargets(step.handoffTo || []);

        appendTerminal({
          agent: step.agentId.toUpperCase(),
          type: step.isDisruption ? 'disruption' : 'thinking',
          mode: modeLabel,
          message: step.isDisruption
            ? `ALERT: ${step.title} — triggering 5-agent cascade...`
            : `Thinking: ${step.title}...`,
        });

        await new Promise((r) => setTimeout(r, 550));

        const res = await api.runSequenceStep(i);
        for (const msg of res.logsEmitted || []) {
          appendTerminal({
            agent: step.agentId.toUpperCase(),
            type: step.id.includes('quality') ? 'verified' : step.handoffTo?.length ? 'handoff' : 'info',
            mode: modeLabel,
            message: msg,
          });
        }

        setCompletedSteps((prev) => [...prev, i]);
        const freshOv = await api.getOverview();
        setData(freshOv);

        if (step.isDisruption) {
          setActionMsg('5 Days Before Event: Venue changed to Hall A! Marketing, Registration, Catering, Budget & Quality Checker auto-synced.');
        }

        await new Promise((r) => setTimeout(r, 350));
      }

      setActiveAgentId(null);
      setActiveHandoffTargets([]);
      setActiveStepIdx(null);
      setActionMsg('Simulation Complete! All 4 phases, unexpected venue change cascade, Quality Checker audit, and Thank-You drafts succeeded.');
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 6000);
    } catch (e: any) {
      setActionMsg(`Simulation error: ${e.message}`);
    } finally {
      setIsSimRunning(false);
    }
  };

  const handleVerify = async () => {
    setBusy(true);
    try {
      const res = await api.verifyPhase();
      setActionMsg(res.summary);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleAdvance = async () => {
    setBusy(true);
    try {
      const res = await api.advancePhase();
      setActionMsg(res.blocked_reason || res.message);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleScenario = async (scenario: string) => {
    setBusy(true);
    try {
      const res = await api.triggerScenario(scenario);
      setActionMsg(res.message);
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { eventState, totalRegistrations, budgetSpent, activeAgentsCount, completedTasksCount, totalTasksCount, recentLogs, tasks, agents } = data;
  const budgetPct = Math.round((budgetSpent / eventState.total_budget) * 100);
  const unresolvedConflicts = (eventState.conflicts || []).filter((c: any) => !c.resolved);

  const content = (
    <div className={`space-y-6 ${presentationMode ? 'max-w-[1440px] mx-auto' : ''}`}>
      <ConfettiCelebration active={showConfetti} />

      <PageHeader
        title={presentationMode ? 'NEXUS 2027 — Live AI Presentation Stage' : 'NEXUS Command Overview'}
        subtitle={`${eventState.venue_room} • ${eventState.location} • Shared Board v${eventState.version}`}
        actions={
          <>
            <button
              onClick={handleRunFullSimulation}
              disabled={isSimRunning || busy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 text-white shadow-lg shadow-violet-500/30 hover:opacity-95 hover:scale-[1.02] active:scale-[0.99] transition disabled:opacity-50"
            >
              <Play className={`w-4 h-4 fill-current ${isSimRunning ? 'animate-pulse' : ''}`} />
              {isSimRunning ? 'Running AI Simulation...' : 'Run AI Event Simulation'}
            </button>

            <button
              onClick={() => setPresentationMode(!presentationMode)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              {presentationMode ? <Minimize2 className="w-4 h-4 text-cyan-400" /> : <Maximize2 className="w-4 h-4 text-violet-400" />}
              {presentationMode ? 'Exit Stage' : 'Presentation Mode'}
            </button>

            {!presentationMode && (
              <>
                <button
                  onClick={handleVerify}
                  disabled={busy || isSimRunning}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 transition disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4 text-teal-400" />
                  Quality Check
                </button>
                <button
                  onClick={handleAdvance}
                  disabled={busy || isSimRunning}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-800 text-white hover:bg-zinc-700 border border-zinc-700 transition disabled:opacity-50"
                >
                  Advance Phase <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </>
        }
      />

      <AnimatePresence>
        {actionMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="glass-card rounded-xl px-4 py-3 border-violet-500/40 flex items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
              <Sparkles className="w-4 h-4 text-violet-400 shrink-0" />
              <span className="font-medium">{actionMsg}</span>
            </div>
            <button onClick={() => setActionMsg(null)} className="text-zinc-400 hover:text-zinc-200">Dismiss</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Phase Stepper */}
      <div className="glass-card rounded-2xl p-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((p) => {
            const active = eventState.current_phase === p;
            const done = eventState.current_phase > p || (p === 4 && eventState.phase_verified);
            return (
              <div
                key={p}
                className={`rounded-xl p-3.5 border transition-all ${
                  active
                    ? 'bg-gradient-to-br from-violet-500/15 to-cyan-500/5 border-violet-500/40 shadow-sm'
                    : done
                    ? 'bg-emerald-500/5 border-emerald-500/25'
                    : 'bg-zinc-100/50 dark:bg-zinc-900/50 border-zinc-200/80 dark:border-zinc-800'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={active ? 'text-violet-400 font-semibold' : done ? 'text-emerald-400' : 'text-zinc-500'}>
                    {PHASE_LABELS[p].timing}
                  </span>
                  {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <div className="text-xs font-semibold mt-1 text-zinc-900 dark:text-white">{PHASE_LABELS[p].title}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-card glass-card-interactive rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Total Registrations</span>
            <div className="p-1.5 rounded-lg bg-cyan-500/10">
              <Users className="w-4 h-4 text-cyan-400" />
            </div>
          </div>
          <div className="text-2xl font-bold mt-2 font-mono tracking-tight">
            <AnimatedNumber value={totalRegistrations} /> <span className="text-xs font-normal text-zinc-500">/ {eventState.venue_capacity} cap</span>
          </div>
          <div className="mt-2.5 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                totalRegistrations > eventState.venue_capacity ? 'bg-red-500' : 'bg-gradient-to-r from-cyan-500 to-violet-500'
              }`}
              style={{ width: `${Math.min(100, Math.round((totalRegistrations / eventState.venue_capacity) * 100))}%` }}
            />
          </div>
        </div>

        <div className="glass-card glass-card-interactive rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Budget Utilization</span>
            <div className="p-1.5 rounded-lg bg-violet-500/10">
              <Wallet className="w-4 h-4 text-violet-400" />
            </div>
          </div>
          <div className="text-2xl font-bold mt-2 font-mono tracking-tight">
            <AnimatedNumber value={budgetSpent} prefix="INR " />
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 mt-1.5">
            <span>of INR {eventState.total_budget.toLocaleString('en-IN')}</span>
            <span className={budgetPct > 100 ? 'text-red-400 font-semibold' : 'text-emerald-400 font-medium'}>{budgetPct}%</span>
          </div>
        </div>

        <div className="glass-card glass-card-interactive rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Active AI Agents</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10">
              <Bot className="w-4 h-4 text-emerald-400" />
            </div>
          </div>
          <div className="text-2xl font-bold mt-2 font-mono tracking-tight"><AnimatedNumber value={activeAgentsCount} /> / 8</div>
          <div className="text-[11px] text-zinc-500 mt-1.5">
            {eventState.phase_verified ? 'Phase verified & ready' : 'Awaiting phase verification'}
          </div>
        </div>

        <div className="glass-card glass-card-interactive rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Completed Tasks</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10">
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <div className="text-2xl font-bold mt-2 font-mono tracking-tight">
            <AnimatedNumber value={completedTasksCount} /> / {totalTasksCount}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1.5">
            {unresolvedConflicts.length > 0 ? (
              <span className="text-red-400 font-medium">{unresolvedConflicts.length} active conflict(s)</span>
            ) : (
              'Zero unresolved conflicts'
            )}
          </div>
        </div>
      </div>

      {/* Cinematic Animated AI Network Visualization */}
      <AINetworkViz
        agents={agents}
        recentLogs={recentLogs}
        boardVersion={eventState.version}
        currentPhase={eventState.current_phase}
        activeAgentId={activeAgentId}
        activeHandoffTargets={activeHandoffTargets}
        liveAI={liveAI}
        onSelectAgent={presentationMode ? undefined : () => onNavigate('agents')}
      />

      {/* Interactive Timeline + Live Agent Execution Terminal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SimulationTimeline
          steps={sequenceSteps}
          currentStepIndex={activeStepIdx}
          completedSteps={completedSteps}
          isRunning={isSimRunning}
        />
        <LiveTerminal lines={terminalLines} isRunning={isSimRunning} />
      </div>

      {!presentationMode && (
        <>
          {/* Unexpected Scenario Simulator */}
          <div className="glass-card rounded-2xl p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" /> Inject Realistic Event Disruption
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Test dynamic agent handoffs, conflict detection, and human approval gates.
                </p>
              </div>
              <button
                onClick={() => onNavigate('board')}
                className="text-xs text-violet-400 hover:underline self-start sm:self-auto"
              >
                Inspect Shared Board →
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'registration_surge', label: 'Registration Surge (+72)' },
                { id: 'venue_room_change', label: 'Venue Room Upgrade (Hall A)' },
                { id: 'catering_change', label: 'Catering & Dietary Spike' },
                { id: 'budget_exceeded', label: 'Budget Exceeds Limit' },
                { id: 'speaker_cancellation', label: 'Keynote Speaker Cancels' },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleScenario(s.id)}
                  disabled={busy || isSimRunning}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-100 dark:bg-zinc-900 hover:bg-violet-500/15 hover:text-violet-400 border border-zinc-200 dark:border-zinc-800 hover:border-violet-500/40 transition disabled:opacity-50"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Activity Feed & Upcoming Milestones */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold">Live Agent Activity Feed</h2>
                <button onClick={() => onNavigate('replay')} className="text-xs text-cyan-400 hover:underline">
                  Open Event Replay →
                </button>
              </div>
              <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                {recentLogs.map((log: any) => {
                  let outText = log.output_payload;
                  try {
                    const parsed = JSON.parse(log.output_payload);
                    outText = parsed.action || parsed.summary || parsed.alert || JSON.stringify(parsed);
                  } catch {
                    // keep string
                  }
                  return (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/70 dark:border-zinc-800/80 flex items-start justify-between gap-3 hover:border-zinc-700 transition"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-violet-500 dark:text-violet-400">{log.agent_name}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                            {log.trigger_event}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400">
                            Phase {log.phase}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-700 dark:text-zinc-300 mt-1">{outText}</p>
                      </div>
                      <span className="text-[10px] font-mono text-zinc-500 shrink-0">{log.duration_ms}ms</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold">Upcoming Milestones & Gates</h2>
                <Clock className="w-4 h-4 text-zinc-400" />
              </div>
              <div className="space-y-2.5">
                {tasks.slice(0, 6).map((t: any) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/70 dark:border-zinc-800/80"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium truncate">{t.title}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0 ${
                          t.status === 'verified'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : t.status === 'awaiting_approval'
                            ? 'bg-amber-500/15 text-amber-400'
                            : 'bg-zinc-500/15 text-zinc-400'
                        }`}
                      >
                        {t.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-1 flex items-center justify-between">
                      <span>Agent: {t.assigned_agent}</span>
                      {t.requires_approval && t.approval_status === 'pending' && (
                        <span className="text-amber-400 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Approval needed
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  if (presentationMode) {
    return createPortal(
      <div className="fixed inset-0 z-[100] bg-[#09090B] text-zinc-100 p-4 sm:p-6 lg:p-10 overflow-y-auto">
        {content}
      </div>,
      document.body
    );
  }

  return content;
}
