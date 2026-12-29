import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  GitBranch,
  Layers,
  Play,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ParticleField3D } from '../components/ParticleField3D';

const AGENTS_PREVIEW = [
  { name: 'Coordinator', role: 'Task Delegation & Sync', color: '#8B5CF6' },
  { name: 'Venue', role: 'Capacity & Room Ops', color: '#06B6D4' },
  { name: 'Marketing', role: 'Flyers & Invitations', color: '#EC4899' },
  { name: 'Registration', role: 'Attendee Intake & QR', color: '#10B981' },
  { name: 'Catering', role: 'Dietary & Meal Sync', color: '#F59E0B' },
  { name: 'Budget', role: 'INR 200,000 Guardrail', color: '#3B82F6' },
  { name: 'Follow-up', role: 'Speakers & Thank-You', color: '#6366F1' },
  { name: 'Quality Checker', role: 'Phase Gate Audits', color: '#14B8A6' },
];

export function LandingPage({
  onLaunchDashboard,
  onWatchDemo,
}: {
  onLaunchDashboard: () => void;
  onWatchDemo: () => void;
}) {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 relative overflow-x-hidden">
      <ParticleField3D />

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090B]/75 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-violet-500/25">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold tracking-tight text-white">NEXUS 2027</span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-400">
            <button onClick={() => scrollTo('features')} className="hover:text-white transition">Features</button>
            <button onClick={() => scrollTo('workflow')} className="hover:text-white transition">Workflow</button>
            <button onClick={() => scrollTo('agents')} className="hover:text-white transition">AI Agents</button>
            <button onClick={() => scrollTo('analytics')} className="hover:text-white transition">Analytics</button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onWatchDemo}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-zinc-700 hover:bg-zinc-800 transition"
            >
              <Play className="w-3.5 h-3.5 text-cyan-400" /> Watch Demo
            </button>
            <button
              onClick={onLaunchDashboard}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-violet-600 to-cyan-600 text-white hover:opacity-95 shadow-lg shadow-violet-500/25 transition"
            >
              Launch Dashboard <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/30 text-xs font-medium text-violet-300">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              Handshake AI Skills Studio • Agent Handoffs
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-white">
              Run Your Own Event With a{' '}
              <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
                Coordinated AI Team
              </span>
            </h1>

            <p className="text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
              From the first flyer to the final thank-you. Orchestrate 8 specialized AI agents for{' '}
              <strong className="text-zinc-200">AI Startup &amp; Innovation Summit 2027</strong> in Pune—with a
              version-controlled Shared Event Board, human approval gates, and Quality Checker verification.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={onLaunchDashboard}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 text-white shadow-xl shadow-violet-500/30 hover:scale-[1.02] transition"
              >
                Launch Dashboard <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onWatchDemo}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold bg-zinc-900/90 border border-zinc-700 text-white hover:bg-zinc-800 transition"
              >
                <Play className="w-4 h-4 text-cyan-400 fill-current" /> Watch Live Demo
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-zinc-800/80 max-w-lg text-xs">
              <div>
                <div className="text-lg font-bold font-mono text-white">8 Agents</div>
                <div className="text-zinc-500">Autonomous Handoffs</div>
              </div>
              <div>
                <div className="text-lg font-bold font-mono text-cyan-400">200 Seats</div>
                <div className="text-zinc-500">Pune • Mar 20, 2027</div>
              </div>
              <div>
                <div className="text-lg font-bold font-mono text-violet-400">INR 200K</div>
                <div className="text-zinc-500">Enforced Guardrail</div>
              </div>
            </div>
          </motion.div>

          {/* Animated Hero Neural Mesh Graphic */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-2xl bg-[#111116]/90 backdrop-blur-xl border border-zinc-800 p-5 shadow-2xl relative overflow-hidden">
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="font-mono text-cyan-400">NEXUS NEURAL MESH</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-mono">
                  LIVE HANDOFFS
                </span>
              </div>
              <svg viewBox="0 0 400 300" className="w-full h-auto">
                <defs>
                  <linearGradient id="heroLine" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#8B5CF6" />
                    <stop offset="100%" stopColor="#06B6D4" />
                  </linearGradient>
                </defs>
                <circle cx="200" cy="150" r="95" fill="none" stroke="#27272a" strokeDasharray="4 5" />
                {[
                  [200, 55],
                  [310, 95],
                  [320, 195],
                  [200, 245],
                  [80, 195],
                  [90, 95],
                ].map(([x, y], i) => (
                  <g key={i}>
                    <line x1="200" y1="150" x2={x} y2={y} stroke="url(#heroLine)" strokeWidth="1.8" strokeOpacity="0.65" />
                    <circle r="3.5" fill="#22d3ee">
                      <animateMotion dur={`${1.6 + i * 0.25}s`} repeatCount="indefinite" path={`M 200 150 L ${x} ${y}`} />
                    </circle>
                    <circle cx={x} cy={y} r="18" fill="#18181b" stroke="#8B5CF6" strokeWidth="1.8" />
                  </g>
                ))}
                <circle cx="200" cy="150" r="30" fill="#8B5CF6" fillOpacity="0.2" stroke="#22d3ee" strokeWidth="2" />
                <text x="200" y="154" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700">COORDINATOR</text>
              </svg>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-16 border-t border-zinc-800/80">
        <div className="mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">Engineered for Zero-Stale-State Coordination</h2>
          <p className="text-sm text-zinc-400 mt-1">Every agent reads and writes to a single version-controlled Shared Event Board.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { icon: Layers, title: 'Versioned Shared Event Board', desc: 'Immutable snapshots, dependency tracking, and automatic stale-information detection across all 8 agents.' },
            { icon: ShieldCheck, title: 'Quality Checker & Approval Gates', desc: 'Blocks phase transitions when capacity, budget, or human approvals are unresolved.' },
            { icon: Zap, title: '5-Day-Out Disruption Recovery', desc: 'Unexpected venue changes automatically cascade to Marketing, Registration, Catering, Budget, and Quality Checker.' },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="glass-card glass-card-interactive rounded-2xl p-6">
                <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-cyan-400" />
                </div>
                <h3 className="text-base font-semibold text-white">{f.title}</h3>
                <p className="text-xs text-zinc-400 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-16 border-t border-zinc-800/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
              <GitBranch className="w-6 h-6 text-violet-400" /> 4-Phase Event Lifecycle
            </h2>
            <p className="text-sm text-zinc-400 mt-1">Simulated end-to-end with deterministic replay and optional live AI models.</p>
          </div>
          <button onClick={onWatchDemo} className="text-xs font-semibold text-cyan-400 hover:underline self-start sm:self-auto">
            Run Live Simulation Now →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { phase: 'Phase 1 • 3 Weeks Out', title: 'Launch & Venue Hold', desc: 'Coordinator delegates tasks, Venue locks Hall B, Budget validates INR 200K, Marketing launches flyer.' },
            { phase: 'Phase 2 • 5 Days Out', title: 'Unexpected Venue Change', desc: 'Hall B upgrades to Hall A. Marketing, Registration, Catering, Budget, and Quality Checker auto-sync.' },
            { phase: 'Phase 3 • Event Day', title: 'Live Summit Operations', desc: 'QR check-ins, live schedule tracking, issue resolution, and real-time attendance telemetry.' },
            { phase: 'Phase 4 • Post-Event', title: 'Thank-You & Audit Report', desc: 'Follow-up Agent drafts thank-you emails (approval-gated) and generates downloadable Markdown/JSON/CSV reports.' },
          ].map((p) => (
            <div key={p.phase} className="glass-card rounded-2xl p-5">
              <div className="text-[11px] font-mono text-cyan-400">{p.phase}</div>
              <h3 className="text-sm font-semibold text-white mt-1.5">{p.title}</h3>
              <p className="text-xs text-zinc-400 mt-2 leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 8 Agents */}
      <section id="agents" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-16 border-t border-zinc-800/80">
        <h2 className="text-2xl sm:text-3xl font-bold text-white mb-8 flex items-center gap-2">
          <Bot className="w-6 h-6 text-cyan-400" /> 8 Specialized AI Agents
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {AGENTS_PREVIEW.map((a) => (
            <div key={a.name} className="glass-card glass-card-interactive rounded-xl p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0" style={{ backgroundColor: a.color }}>
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">{a.name} Agent</div>
                <div className="text-[11px] text-zinc-400">{a.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Analytics Highlight */}
      <section id="analytics" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-16 border-t border-zinc-800/80">
        <div className="glass-card rounded-2xl p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-mono text-violet-400 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4" /> LOG-COMPUTED BENCHMARK
            </div>
            <h2 className="text-2xl font-bold text-white">Coordinated AI Team vs. Uncoordinated AI Team</h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Every metric—Information Accuracy, Total Handoffs, Errors Detected, Budget Utilization, and Task Completion Rate—is
              calculated directly from SQLite execution logs. Zero hardcoded outcomes.
            </p>
          </div>
          <button
            onClick={onLaunchDashboard}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold bg-white text-zinc-950 hover:bg-zinc-200 transition shrink-0"
          >
            <CheckCircle2 className="w-4 h-4 text-violet-600" /> Explore Live Dashboard
          </button>
        </div>
      </section>
    </div>
  );
}
