import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Plus, Search, UserCheck, Users } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorState, LoadingState, PageHeader } from '../components/PageHeader';
import { AttendeeRecord } from '../types';

export function RegistrationManagement() {
  const [attendees, setAttendees] = useState<AttendeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [dietFilter, setDietFilter] = useState<string>('All');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'Developer' | 'Founder' | 'Investor' | 'Student'>('Developer');
  const [dietary, setDietary] = useState<'Standard' | 'Vegetarian' | 'Vegan' | 'Jain' | 'Gluten-Free'>('Standard');
  const [org, setOrg] = useState('');

  const load = async () => {
    try {
      setError(null);
      const res = await api.getAttendees();
      setAttendees(res.attendees);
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
    if (!name.trim() || !email.trim()) return;
    await api.addAttendee({ name, email, role, organization: org || 'Pune Tech', dietary });
    setName('');
    setEmail('');
    setOrg('');
    await load();
  };

  const handleCheckin = async (att: AttendeeRecord) => {
    await api.toggleCheckin(att.id, !att.checked_in);
    await load();
  };

  const filtered = useMemo(() => {
    return attendees.filter((a) => {
      const matchesQ =
        !query ||
        a.name.toLowerCase().includes(query.toLowerCase()) ||
        a.email.toLowerCase().includes(query.toLowerCase()) ||
        a.organization.toLowerCase().includes(query.toLowerCase());
      const matchesRole = roleFilter === 'All' || a.role === roleFilter;
      const matchesDiet = dietFilter === 'All' || a.dietary === dietFilter;
      return matchesQ && matchesRole && matchesDiet;
    });
  }, [attendees, query, roleFilter, dietFilter]);

  if (loading) return <LoadingState label="Loading Registrations..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const checkedInCount = attendees.filter((a) => a.checked_in).length;
  const dietaryCounts = attendees.reduce<Record<string, number>>((acc, a) => {
    acc[a.dietary] = (acc[a.dietary] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <PageHeader
        title="Registration Management"
        subtitle={`${attendees.length} registered attendees • ${checkedInCount} checked in`}
        actions={
          <a
            href="/api/export/csv"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition"
          >
            <Download className="w-4 h-4 text-cyan-400" /> Export CSV
          </a>
        }
      />

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="glass-card rounded-xl p-3.5">
          <div className="text-[11px] text-zinc-500 flex items-center gap-1"><Users className="w-3.5 h-3.5 text-cyan-400" /> Total</div>
          <div className="text-xl font-bold font-mono mt-1">{attendees.length}</div>
        </div>
        <div className="glass-card rounded-xl p-3.5">
          <div className="text-[11px] text-zinc-500 flex items-center gap-1"><UserCheck className="w-3.5 h-3.5 text-emerald-400" /> Checked In</div>
          <div className="text-xl font-bold font-mono mt-1 text-emerald-400">{checkedInCount}</div>
        </div>
        {['Vegetarian', 'Vegan', 'Jain'].map((d) => (
          <div key={d} className="glass-card rounded-xl p-3.5">
            <div className="text-[11px] text-zinc-500">{d} Meals</div>
            <div className="text-xl font-bold font-mono mt-1">{dietaryCounts[d] || 0}</div>
          </div>
        ))}
      </div>

      {/* Add Attendee */}
      <form onSubmit={handleAdd} className="glass-card rounded-xl p-4 grid grid-cols-1 sm:grid-cols-6 gap-2">
        <input
          type="text"
          placeholder="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs"
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs"
        />
        <input
          type="text"
          placeholder="Organization"
          value={org}
          onChange={(e) => setOrg(e.target.value)}
          className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as any)}
          className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs"
        >
          <option value="Developer">Developer</option>
          <option value="Founder">Founder</option>
          <option value="Investor">Investor</option>
          <option value="Student">Student</option>
        </select>
        <select
          value={dietary}
          onChange={(e) => setDietary(e.target.value as any)}
          className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs"
        >
          <option value="Standard">Standard</option>
          <option value="Vegetarian">Vegetarian</option>
          <option value="Vegan">Vegan</option>
          <option value="Jain">Jain</option>
          <option value="Gluten-Free">Gluten-Free</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-500 transition py-2"
        >
          <Plus className="w-3.5 h-3.5" /> Register
        </button>
      </form>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email, or organization..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs"
        >
          <option value="All">All Roles</option>
          <option value="Developer">Developer</option>
          <option value="Founder">Founder</option>
          <option value="Investor">Investor</option>
          <option value="Student">Student</option>
        </select>
        <select
          value={dietFilter}
          onChange={(e) => setDietFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs"
        >
          <option value="All">All Dietary</option>
          <option value="Standard">Standard</option>
          <option value="Vegetarian">Vegetarian</option>
          <option value="Vegan">Vegan</option>
          <option value="Jain">Jain</option>
          <option value="Gluten-Free">Gluten-Free</option>
        </select>
      </div>

      {/* Attendee Table */}
      <div className="glass-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto max-h-[460px]">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-500 uppercase text-[10px] sticky top-0">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Dietary</th>
                <th className="px-4 py-3">Ticket</th>
                <th className="px-4 py-3">Check-In</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {filtered.slice(0, 80).map((a) => (
                <tr key={a.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40">
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{a.name}</div>
                    <div className="text-[11px] text-zinc-500">{a.email}</div>
                  </td>
                  <td className="px-4 py-2.5 text-zinc-500">{a.organization}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded bg-violet-500/10 text-violet-400 text-[11px]">{a.role}</span>
                  </td>
                  <td className="px-4 py-2.5 text-zinc-400">{a.dietary}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">{a.ticket_type}</td>
                  <td className="px-4 py-2.5">
                    <button
                      onClick={() => handleCheckin(a)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium transition ${
                        a.checked_in
                          ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                          : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-cyan-500/20 hover:text-cyan-400'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {a.checked_in ? 'Checked In' : 'Check In'}
                    </button>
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
