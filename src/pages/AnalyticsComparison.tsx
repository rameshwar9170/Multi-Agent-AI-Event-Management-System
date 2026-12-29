import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../lib/api';
import { ErrorState, LoadingState, PageHeader } from '../components/PageHeader';

export function AnalyticsComparison() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setError(null);
      const res = await api.getAnalytics();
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

  if (loading) return <LoadingState label="Calculating Simulation Analytics from Execution Logs..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { coordinated, baseline, logsCount, boardVersion } = data;

  const chartData = [
    {
      metric: 'Info Accuracy (%)',
      Coordinated: coordinated.infoAccuracy,
      Uncoordinated: baseline.infoAccuracy,
    },
    {
      metric: 'Total Handoffs',
      Coordinated: coordinated.totalHandoffs,
      Uncoordinated: baseline.totalHandoffs,
    },
    {
      metric: 'Errors Detected',
      Coordinated: coordinated.errorsDetected,
      Uncoordinated: baseline.errorsDetected,
    },
    {
      metric: 'Budget Util (%)',
      Coordinated: coordinated.budgetUtilization,
      Uncoordinated: baseline.budgetUtilization,
    },
    {
      metric: 'Task Completion (%)',
      Coordinated: coordinated.taskCompletionRate,
      Uncoordinated: baseline.taskCompletionRate,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Coordinated vs. Uncoordinated AI Team"
        subtitle={`Metrics computed directly from ${logsCount} SQLite execution logs (Shared Board v${boardVersion})`}
      />

      {/* Comparison KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-card glass-card-interactive rounded-2xl p-4">
          <div className="text-xs text-zinc-500">Information Accuracy</div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">{coordinated.infoAccuracy}%</div>
          <div className="text-[11px] text-red-400 mt-1">Uncoordinated: {baseline.infoAccuracy}%</div>
        </div>
        <div className="glass-card glass-card-interactive rounded-2xl p-4">
          <div className="text-xs text-zinc-500">Total Handoffs</div>
          <div className="text-2xl font-bold font-mono text-violet-400 mt-1">{coordinated.totalHandoffs}</div>
          <div className="text-[11px] text-zinc-500 mt-1">Uncoordinated: {baseline.totalHandoffs}</div>
        </div>
        <div className="glass-card glass-card-interactive rounded-2xl p-4">
          <div className="text-xs text-zinc-500">Errors Detected</div>
          <div className="text-2xl font-bold font-mono text-cyan-400 mt-1">{coordinated.errorsDetected}</div>
          <div className="text-[11px] text-zinc-500 mt-1">Uncoordinated: {baseline.errorsDetected}</div>
        </div>
        <div className="glass-card glass-card-interactive rounded-2xl p-4">
          <div className="text-xs text-zinc-500">Budget Utilization</div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">{coordinated.budgetUtilization}%</div>
          <div className="text-[11px] text-red-400 mt-1">Uncoordinated: {baseline.budgetUtilization}%</div>
        </div>
        <div className="glass-card glass-card-interactive rounded-2xl p-4">
          <div className="text-xs text-zinc-500">Task Completion Rate</div>
          <div className="text-2xl font-bold font-mono text-violet-400 mt-1">{coordinated.taskCompletionRate}%</div>
          <div className="text-[11px] text-zinc-500 mt-1">Uncoordinated: {baseline.taskCompletionRate}%</div>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="glass-card rounded-2xl p-5">
        <h3 className="text-sm font-semibold mb-4">
          Coordinated AI Team (Shared Event Board) vs. Uncoordinated AI Team (Briefed Once)
        </h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
              <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#a1a1aa' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#a1a1aa' }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                contentStyle={{ backgroundColor: '#111115', borderColor: '#27272a', borderRadius: 10, fontSize: 12 }}
              />
              <Legend />
              <Bar dataKey="Coordinated" name="Coordinated AI Team" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Uncoordinated" name="Uncoordinated AI Team" fill="#52525b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
