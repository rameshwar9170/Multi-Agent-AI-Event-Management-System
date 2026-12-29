import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Wallet } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../lib/api';
import { ErrorState, LoadingState, PageHeader } from '../components/PageHeader';
import { BudgetItem } from '../types';

const COLORS = ['#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EC4899', '#3B82F6'];

export function BudgetManagement() {
  const [totalBudget, setTotalBudget] = useState(200000);
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [allocated, setAllocated] = useState('');
  const [spent, setSpent] = useState('');

  const load = async () => {
    try {
      setError(null);
      const res = await api.getBudget();
      setTotalBudget(res.totalBudget);
      setItems(res.items);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category.trim() || !allocated) return;
    await api.addBudgetItem({
      category,
      description,
      allocated: Number(allocated),
      spent: Number(spent || 0),
    });
    setCategory('');
    setDescription('');
    setAllocated('');
    setSpent('');
    await load();
  };

  const handleApprove = async (id: string) => {
    await api.updateBudgetItem(id, { approved: true });
    await load();
  };

  if (loading) return <LoadingState label="Loading Budget Telemetry..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const totalSpent = items.reduce((sum, i) => sum + i.spent, 0);
  const remaining = totalBudget - totalSpent;
  const overspent = remaining < 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Budget Management"
        subtitle="INR 200,000 Guardrail • Real-time expense tracking & human purchase approvals"
      />

      {overspent && (
        <div className="glass-card rounded-xl p-4 border-red-500/40 bg-red-500/10 flex items-center gap-3 text-xs text-red-300">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <div>
            <strong>Overspending Alert:</strong> Total spend (INR {totalSpent.toLocaleString('en-IN')}) exceeds the INR{' '}
            {totalBudget.toLocaleString('en-IN')} summit budget by INR {Math.abs(remaining).toLocaleString('en-IN')}.
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-xl p-4">
          <div className="text-xs text-zinc-500">Total Summit Budget</div>
          <div className="text-2xl font-bold font-mono mt-1">INR {totalBudget.toLocaleString('en-IN')}</div>
        </div>
        <div className="glass-card rounded-xl p-4">
          <div className="text-xs text-zinc-500">Total Spent / Committed</div>
          <div className={`text-2xl font-bold font-mono mt-1 ${overspent ? 'text-red-400' : 'text-cyan-400'}`}>
            INR {totalSpent.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="glass-card rounded-xl p-4">
          <div className="text-xs text-zinc-500">Remaining Balance</div>
          <div className={`text-2xl font-bold font-mono mt-1 ${overspent ? 'text-red-400' : 'text-emerald-400'}`}>
            INR {remaining.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card rounded-xl p-4">
          <h3 className="text-sm font-semibold mb-4">Allocated vs Spent by Category (INR)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={items}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 10, fill: '#a1a1aa' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#a1a1aa' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                  contentStyle={{ backgroundColor: '#111115', borderColor: '#27272a', borderRadius: 10, fontSize: 12 }}
                />
                <Bar dataKey="allocated" name="Allocated" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="spent" name="Spent" fill="#06B6D4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-xl p-4">
          <h3 className="text-sm font-semibold mb-4">Spend Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={items} dataKey="spent" nameKey="category" cx="50%" cy="50%" outerRadius={85} label>
                  {items.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Add Expense Form */}
      <form onSubmit={handleAdd} className="glass-card rounded-xl p-4 grid grid-cols-1 sm:grid-cols-5 gap-2">
        <input
          type="text"
          placeholder="Category (e.g. Swag)"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs"
        />
        <input
          type="text"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="sm:col-span-2 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs"
        />
        <input
          type="number"
          placeholder="Allocated INR"
          value={allocated}
          onChange={(e) => setAllocated(e.target.value)}
          className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-500 transition py-2"
        >
          <Plus className="w-3.5 h-3.5" /> Add Item
        </button>
      </form>

      {/* Expense Table */}
      <div className="glass-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-100 dark:bg-zinc-900/80 text-zinc-500 uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Owner Agent</th>
                <th className="px-4 py-3">Allocated</th>
                <th className="px-4 py-3">Spent</th>
                <th className="px-4 py-3">Approval</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-medium">{item.category}</td>
                  <td className="px-4 py-3 text-zinc-500">{item.description}</td>
                  <td className="px-4 py-3 font-mono text-cyan-400">{item.owner_agent}</td>
                  <td className="px-4 py-3 font-mono">INR {item.allocated.toLocaleString('en-IN')}</td>
                  <td className={`px-4 py-3 font-mono ${item.spent > item.allocated ? 'text-red-400 font-semibold' : ''}`}>
                    INR {item.spent.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    {item.approved ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                      </span>
                    ) : (
                      <button
                        onClick={() => handleApprove(item.id)}
                        className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 font-medium"
                      >
                        Approve Purchase
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
