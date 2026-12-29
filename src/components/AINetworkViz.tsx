import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Cpu, Sparkles } from 'lucide-react';
import { AgentLogRecord, AgentRecord } from '../types';

const NODE_COORDS: Record<string, { x: number; y: number; short: string }> = {
  coordinator: { x: 400, y: 170, short: 'Coordinator' },
  venue: { x: 145, y: 78, short: 'Venue' },
  marketing: { x: 400, y: 48, short: 'Marketing' },
  registration: { x: 655, y: 78, short: 'Registration' },
  catering: { x: 675, y: 235, short: 'Catering' },
  budget: { x: 125, y: 235, short: 'Budget' },
  followup: { x: 265, y: 298, short: 'Follow-up' },
  quality: { x: 535, y: 298, short: 'Quality Gate' },
};

const LINKS: Array<[string, string]> = [
  ['coordinator', 'venue'],
  ['coordinator', 'marketing'],
  ['coordinator', 'registration'],
  ['coordinator', 'catering'],
  ['coordinator', 'budget'],
  ['coordinator', 'followup'],
  ['coordinator', 'quality'],
  ['registration', 'venue'],
  ['registration', 'catering'],
  ['venue', 'budget'],
  ['venue', 'marketing'],
  ['venue', 'registration'],
  ['venue', 'catering'],
  ['venue', 'quality'],
  ['catering', 'budget'],
  ['followup', 'marketing'],
];

export function AINetworkViz({
  agents,
  recentLogs,
  boardVersion,
  currentPhase,
  activeAgentId,
  activeHandoffTargets = [],
  liveAI = false,
  onSelectAgent,
}: {
  agents: AgentRecord[];
  recentLogs: AgentLogRecord[];
  boardVersion: number;
  currentPhase: number;
  activeAgentId?: string | null;
  activeHandoffTargets?: string[];
  liveAI?: boolean;
  onSelectAgent?: () => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const recentAgentIds = useMemo(() => {
    const set = new Set<string>();
    recentLogs.slice(0, 4).forEach((l) => set.add(l.agent_id));
    return set;
  }, [recentLogs]);

  const latestLog = recentLogs[0];
  const inspectedAgent = agents.find((a) => a.id === (hoveredId || activeAgentId || latestLog?.agent_id || 'coordinator'));
  const inspectedLog = recentLogs.find((l) => l.agent_id === inspectedAgent?.id) || latestLog;

  let inspectedSummary = 'Standing by on Shared Event Board.';
  if (activeAgentId && inspectedAgent?.id === activeAgentId) {
    inspectedSummary = 'Thinking & executing shared board handoff...';
  } else if (inspectedLog) {
    try {
      const parsed = JSON.parse(inspectedLog.output_payload);
      inspectedSummary = parsed.action || parsed.summary || parsed.alert || JSON.stringify(parsed);
    } catch {
      inspectedSummary = inspectedLog.output_payload;
    }
  }

  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 right-10 w-64 h-64 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-10 w-64 h-64 rounded-full bg-cyan-500/10 blur-3xl" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 relative z-10">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-white">
              <Cpu className="w-4 h-4 text-violet-400" />
              Live Multi-Agent Neural Mesh
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-400 border border-violet-500/30">
              Board v{boardVersion} • Phase {currentPhase}
            </span>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                liveAI
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
              }`}
            >
              {liveAI ? 'LIVE AI AGENTS' : 'SIMULATED AGENTS'}
            </span>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
            Glowing beams show active agent thinking and real-time handoff cascades.
          </p>
        </div>
        {onSelectAgent && (
          <button
            onClick={onSelectAgent}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition self-start sm:self-auto"
          >
            Configure Agents →
          </button>
        )}
      </div>

      <div className="relative w-full rounded-xl bg-zinc-950/95 dark:bg-[#08080C] border border-zinc-800/80 overflow-hidden">
        <svg viewBox="0 0 800 340" className="w-full h-auto max-h-[340px] block select-none">
          <defs>
            <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="pulseGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
            <filter id="neonGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle cx="400" cy="170" r="115" fill="none" stroke="#27272a" strokeDasharray="3 6" strokeWidth="1" />
          <circle cx="400" cy="170" r="220" fill="none" stroke="#1f1f23" strokeDasharray="2 8" strokeWidth="1" />
          <circle cx="400" cy="170" r="95" fill="url(#hubGlow)" />

          {LINKS.map(([srcId, dstId], idx) => {
            const s = NODE_COORDS[srcId];
            const d = NODE_COORDS[dstId];
            const isActiveHandoff =
              activeAgentId &&
              ((srcId === activeAgentId && activeHandoffTargets.includes(dstId)) ||
                (dstId === activeAgentId && activeHandoffTargets.includes(srcId)));
            const isHot = isActiveHandoff || recentAgentIds.has(srcId) || recentAgentIds.has(dstId);
            const pathD = `M ${s.x} ${s.y} L ${d.x} ${d.y}`;

            return (
              <g key={`${srcId}-${dstId}`}>
                <path
                  d={pathD}
                  stroke={isActiveHandoff ? '#06B6D4' : isHot ? 'url(#pulseGrad)' : '#27272a'}
                  strokeWidth={isActiveHandoff ? 3 : isHot ? 1.6 : 0.9}
                  strokeOpacity={isActiveHandoff ? 0.95 : isHot ? 0.65 : 0.45}
                  filter={isActiveHandoff ? 'url(#neonGlow)' : undefined}
                  fill="none"
                />
                {(isActiveHandoff || isHot) && (
                  <circle r={isActiveHandoff ? '4.5' : '2.8'} fill={isActiveHandoff ? '#22d3ee' : '#8B5CF6'}>
                    <animateMotion
                      dur={isActiveHandoff ? '0.9s' : `${2.4 + (idx % 3) * 0.5}s`}
                      repeatCount="indefinite"
                      path={pathD}
                    />
                  </circle>
                )}
              </g>
            );
          })}

          {agents.map((agent) => {
            const pos = NODE_COORDS[agent.id];
            if (!pos) return null;
            const isHub = agent.id === 'coordinator';
            const isThinking = activeAgentId === agent.id || agent.status === 'running';
            const isHandoffTarget = activeHandoffTargets.includes(agent.id);
            const isHot = isThinking || isHandoffTarget || recentAgentIds.has(agent.id);
            const isWaiting = agent.status === 'waiting_approval';
            const isPaused = agent.status === 'paused';
            const isHovered = hoveredId === agent.id;

            return (
              <g
                key={agent.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredId(agent.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={onSelectAgent}
              >
                {(isThinking || isHandoffTarget) && (
                  <motion.circle
                    r={isHub ? 38 : 30}
                    fill="none"
                    stroke={isThinking ? '#22d3ee' : agent.color}
                    strokeWidth="2"
                    initial={{ scale: 0.85, opacity: 0.9 }}
                    animate={{ scale: 1.35, opacity: 0 }}
                    transition={{ duration: 1.1, repeat: Infinity }}
                  />
                )}

                <rect
                  x={isHub ? -60 : -54}
                  y={isHub ? -25 : -21}
                  width={isHub ? 120 : 108}
                  height={isHub ? 50 : 42}
                  rx="11"
                  fill={isThinking ? '#181826' : '#111116'}
                  stroke={
                    isThinking
                      ? '#22d3ee'
                      : isHandoffTarget
                      ? '#8B5CF6'
                      : isHovered
                      ? '#ffffff'
                      : isWaiting
                      ? '#f59e0b'
                      : isPaused
                      ? '#52525b'
                      : agent.color
                  }
                  strokeWidth={isThinking || isHovered || isHub ? 2.2 : 1.4}
                  filter={isThinking ? 'url(#neonGlow)' : undefined}
                />

                <circle
                  cx={isHub ? -42 : -38}
                  cy="0"
                  r="4"
                  fill={isThinking ? '#22d3ee' : isPaused ? '#71717a' : isWaiting ? '#f59e0b' : '#10b981'}
                />

                <text
                  x="6"
                  y="-3"
                  textAnchor="middle"
                  fill="#f4f4f5"
                  fontSize={isHub ? '11' : '10'}
                  fontWeight="700"
                  fontFamily="Inter, sans-serif"
                >
                  {pos.short}
                </text>
                <text
                  x="6"
                  y="11"
                  textAnchor="middle"
                  fill={isThinking ? '#22d3ee' : '#a1a1aa'}
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {isThinking ? 'thinking...' : `${agent.tasks_completed} runs • ${agent.status === 'waiting_approval' ? 'gate' : agent.status}`}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="px-4 py-2.5 border-t border-zinc-800/80 bg-zinc-900/75 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="font-semibold text-violet-400 shrink-0">{inspectedAgent?.name}:</span>
            <span className="text-zinc-300 truncate">{inspectedSummary}</span>
          </div>
          {inspectedLog && (
            <span className="text-[10px] font-mono text-zinc-400 shrink-0 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-violet-400" />
              {inspectedLog.trigger_event} ({inspectedLog.duration_ms}ms)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
