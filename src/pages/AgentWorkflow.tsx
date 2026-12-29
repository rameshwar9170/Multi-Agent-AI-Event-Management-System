import React, { useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  Edge,
  MiniMap,
  Node,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Activity } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorState, LoadingState, PageHeader } from '../components/PageHeader';
import { AgentLogRecord, AgentRecord } from '../types';

const INITIAL_POSITIONS: Record<string, { x: number; y: number }> = {
  coordinator: { x: 320, y: 30 },
  venue: { x: 40, y: 175 },
  marketing: { x: 320, y: 175 },
  registration: { x: 600, y: 175 },
  catering: { x: 600, y: 335 },
  budget: { x: 40, y: 335 },
  followup: { x: 320, y: 335 },
  quality: { x: 320, y: 480 },
};

const HANDOFF_EDGES: Array<{ id: string; source: string; target: string; label: string; trigger: string; dataFlow: string }> = [
  { id: 'e-c-v', source: 'coordinator', target: 'venue', label: 'Venue Hold', trigger: 'phase_1_init / registration_surge', dataFlow: 'expected_attendees -> venue_capacity' },
  { id: 'e-c-m', source: 'coordinator', target: 'marketing', label: 'Launch Promo', trigger: 'venue_confirmed', dataFlow: 'venue_room, keynote_speaker -> flyer & copy' },
  { id: 'e-m-r', source: 'marketing', target: 'registration', label: 'Drive Signups', trigger: 'marketing_launched', dataFlow: 'campaign_links -> attendee_intake' },
  { id: 'e-r-v', source: 'registration', target: 'venue', label: 'Capacity Check', trigger: 'registration_surge', dataFlow: 'attendee_count > venue_capacity -> room_upgrade' },
  { id: 'e-r-cat', source: 'registration', target: 'catering', label: 'Dietary Sync', trigger: 'registration_surge / phase_2_init', dataFlow: 'dietary_counts -> catering_headcount' },
  { id: 'e-v-b', source: 'venue', target: 'budget', label: 'Venue Cost', trigger: 'venue_room_change', dataFlow: 'room_fee -> budget_items' },
  { id: 'e-cat-b', source: 'catering', target: 'budget', label: 'Catering Cost', trigger: 'catering_change', dataFlow: 'meal_cost_delta -> budget_items' },
  { id: 'e-c-f', source: 'coordinator', target: 'followup', label: 'Speaker & Thanks', trigger: 'speaker_cancellation / phase_4_init', dataFlow: 'keynote_status -> replacement & thank-you' },
  { id: 'e-b-q', source: 'budget', target: 'quality', label: 'Budget Audit', trigger: 'verify_phase', dataFlow: 'spent <= 200000 & conflicts == 0' },
  { id: 'e-f-q', source: 'followup', target: 'quality', label: 'Comms Audit', trigger: 'verify_phase', dataFlow: 'approvals_complete -> phase_verified' },
];

export function AgentWorkflow() {
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [logs, setLogs] = useState<AgentLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedInfo, setSelectedInfo] = useState<{ title: string; details: string; extra?: string; latest?: string } | null>(null);

  const load = async () => {
    try {
      setError(null);
      const res = await api.getAgents();
      setAgents(res.agents);
      setLogs(res.logs);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const activeAgentIds = useMemo(() => new Set(logs.slice(0, 6).map((l) => l.agent_id)), [logs]);

  if (loading) return <LoadingState label="Rendering Multi-Agent Graph..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const nodes: Node[] = agents.map((a) => {
    const isHot = activeAgentIds.has(a.id);
    return {
      id: a.id,
      position: INITIAL_POSITIONS[a.id] || { x: 100, y: 100 },
      data: {
        label: (
          <div className="text-left">
            <div className="flex items-center justify-between gap-1.5">
              <div className="text-[11px] font-bold text-white truncate">{a.name}</div>
              {isHot && <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />}
            </div>
            <div className="text-[10px] text-zinc-300 mt-0.5">{a.role}</div>
            <div className="text-[9px] font-mono text-cyan-300 mt-1">
              {a.model} • {a.tasks_completed} runs
            </div>
          </div>
        ),
      },
      style: {
        background: '#121218',
        border: `2px solid ${a.color}`,
        borderRadius: '12px',
        padding: '10px 12px',
        width: 205,
        boxShadow: isHot ? `0 0 24px ${a.color}40` : `0 0 14px ${a.color}20`,
      },
    };
  });

  const edges: Edge[] = HANDOFF_EDGES.map((e) => {
    const isHot = activeAgentIds.has(e.source) && activeAgentIds.has(e.target);
    return {
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.label,
      animated: true,
      style: {
        stroke: isHot ? '#06B6D4' : '#8B5CF6',
        strokeWidth: isHot ? 2.5 : 1.5,
        opacity: isHot ? 1 : 0.65,
      },
      labelStyle: { fill: '#f4f4f5', fontSize: 10, fontWeight: 600 },
      labelBgStyle: { fill: '#18181b', fillOpacity: 0.92 },
    };
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Agent Workflow & Handoff Graph"
        subtitle="Live execution topology — cyan edges indicate active recent handoffs on the Shared Board."
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 glass-card rounded-2xl overflow-hidden h-[560px]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            fitView
            onNodeClick={(_, node) => {
              const agent = agents.find((a) => a.id === node.id);
              const latestLog = logs.find((l) => l.agent_id === node.id);
              if (agent) {
                setSelectedInfo({
                  title: agent.name,
                  details: `Triggers: ${agent.triggers.join(', ')}`,
                  extra: `Reads: [${agent.read_permissions.join(', ')}] | Writes: [${agent.write_permissions.join(', ')}]`,
                  latest: latestLog ? `${latestLog.trigger_event}: ${latestLog.output_payload}` : undefined,
                });
              }
            }}
            onEdgeClick={(_, edge) => {
              const meta = HANDOFF_EDGES.find((h) => h.id === edge.id);
              if (meta) {
                setSelectedInfo({
                  title: `Handoff: ${meta.label}`,
                  details: `Trigger Event: ${meta.trigger}`,
                  extra: `Data Flow: ${meta.dataFlow}`,
                });
              }
            }}
          >
            <Background color="#27272a" gap={18} />
            <Controls />
            <MiniMap nodeColor="#8B5CF6" maskColor="rgba(9,9,11,0.75)" />
          </ReactFlow>
        </div>

        <div className="glass-card rounded-2xl p-4 space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" /> Trigger & Data Flow Inspector
          </h3>
          {selectedInfo ? (
            <div className="space-y-2.5 text-xs">
              <div className="font-semibold text-violet-400">{selectedInfo.title}</div>
              <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-mono text-[11px]">
                {selectedInfo.details}
              </div>
              {selectedInfo.extra && (
                <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-mono text-[11px] text-cyan-400">
                  {selectedInfo.extra}
                </div>
              )}
              {selectedInfo.latest && (
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 font-mono text-[11px] text-emerald-300 break-words">
                  Latest: {selectedInfo.latest}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-zinc-500 leading-relaxed">
              Click any agent node or animated handoff edge in the canvas to inspect its permissions, triggers, and latest execution payload.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
