import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  GitBranch,
  Home,
  Kanban,
  LayoutDashboard,
  Megaphone,
  Menu,
  Moon,
  PlaySquare,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { api } from '../lib/api';

export type NavPageId =
  | 'overview'
  | 'agents'
  | 'board'
  | 'workflow'
  | 'replay'
  | 'budget'
  | 'marketing'
  | 'registrations'
  | 'event-night'
  | 'analytics';

const NAV_GROUPS: Array<{
  label: string;
  items: Array<{ id: NavPageId; label: string; icon: React.ComponentType<any> }>;
}> = [
  {
    label: 'Command & Orchestration',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'agents', label: 'AI Agent Center', icon: Bot },
      { id: 'board', label: 'Shared Event Board', icon: Kanban },
      { id: 'workflow', label: 'Agent Workflow', icon: GitBranch },
      { id: 'replay', label: 'Event Replay', icon: PlaySquare },
    ],
  },
  {
    label: 'Event Operations',
    items: [
      { id: 'budget', label: 'Budget Management', icon: Wallet },
      { id: 'marketing', label: 'Marketing Studio', icon: Megaphone },
      { id: 'registrations', label: 'Registrations', icon: Users },
      { id: 'event-night', label: 'Event Night', icon: Activity },
    ],
  },
  {
    label: 'Intelligence',
    items: [{ id: 'analytics', label: 'Analytics & Compare', icon: BarChart3 }],
  },
];

const SEARCH_INDEX: Array<{ label: string; category: string; page: NavPageId }> = [
  ...NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ label: i.label, category: 'Page', page: i.id }))),
  { label: 'Coordinator Agent', category: 'Agent', page: 'agents' },
  { label: 'Venue Management Agent', category: 'Agent', page: 'agents' },
  { label: 'Marketing & Promotion Agent', category: 'Agent', page: 'agents' },
  { label: 'Registration Agent', category: 'Agent', page: 'agents' },
  { label: 'Catering Agent', category: 'Agent', page: 'agents' },
  { label: 'Budget Management Agent', category: 'Agent', page: 'agents' },
  { label: 'Follow-up Agent', category: 'Agent', page: 'agents' },
  { label: 'Quality Checker Agent', category: 'Agent', page: 'agents' },
  { label: 'Human Approval Gates', category: 'Board', page: 'board' },
  { label: 'Event Flyer & Invitations', category: 'Marketing', page: 'marketing' },
];

export function Layout({
  activePage,
  onNavigate,
  onReset,
  onBackToLanding,
  children,
}: {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
  onReset: () => Promise<void>;
  onBackToLanding: () => void;
  children: React.ReactNode;
}) {
  const [dark, setDark] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Array<{ id: string; text: string; page: NavPageId }>>([]);
  const [modeInfo, setModeInfo] = useState<{ liveAI: boolean; modeLabel: string }>({
    liveAI: false,
    modeLabel: 'Deterministic Simulation Mode',
  });
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    api.getHealth().then((h) => setModeInfo({ liveAI: h.liveAI, modeLabel: h.modeLabel })).catch(() => {});
    api.getOverview().then((ov) => {
      const items: Array<{ id: string; text: string; page: NavPageId }> = [];
      for (const c of (ov.eventState?.conflicts || []).filter((x: any) => !x.resolved)) {
        items.push({ id: c.id, text: `Conflict: ${c.message}`, page: 'board' });
      }
      const pending = (ov.tasks || []).filter((t: any) => t.requires_approval && t.approval_status === 'pending');
      for (const t of pending.slice(0, 3)) {
        items.push({ id: t.id, text: `Approval needed: ${t.title}`, page: 'board' });
      }
      if (items.length === 0) {
        items.push({ id: 'ok', text: `Shared Board v${ov.eventState?.version || 1} synchronized.`, page: 'overview' });
      }
      setNotifications(items);
    }).catch(() => {});
  }, [activePage]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return SEARCH_INDEX.filter((s) => s.label.toLowerCase().includes(q)).slice(0, 6);
  }, [searchQuery]);

  const daysUntilEvent = Math.max(
    0,
    Math.ceil((new Date('2027-03-20T09:00:00+05:30').getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  const handleReset = async () => {
    setResetting(true);
    try {
      await onReset();
    } finally {
      setResetting(false);
    }
  };

  const renderSidebar = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full">
        <div className="px-4 py-5 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-violet-500/25 ring-1 ring-white/20 shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-zinc-900 dark:text-white leading-none flex items-center gap-1.5">
                  NEXUS
                  <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-400 border border-violet-500/25">
                    2027
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 font-medium truncate">
                  AI Summit • Pune
                </div>
              </div>
            )}
          </div>
          {!isMobile && (
            <button
              onClick={() => setCollapsed(!collapsed)}
              aria-label="Toggle sidebar"
              className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition shrink-0"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          )}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!isCollapsed && (
                <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  {group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      title={isCollapsed ? item.label : undefined}
                      onClick={() => {
                        onNavigate(item.id);
                        setMobileOpen(false);
                      }}
                      className={`relative w-full flex items-center ${isCollapsed ? 'justify-center' : 'gap-2.5'} px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 ${
                        active
                          ? 'text-violet-700 dark:text-white'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/50'
                      }`}
                    >
                      {active && (
                        <motion.div
                          layoutId="sidebar-active-pill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-lg bg-gradient-to-r from-violet-500/15 via-violet-500/10 to-cyan-500/10 border border-violet-500/30 dark:border-violet-400/30 shadow-sm"
                        />
                      )}
                      <Icon className={`relative z-10 w-4 h-4 shrink-0 ${active ? 'text-violet-500 dark:text-cyan-400' : ''}`} />
                      {!isCollapsed && <span className="relative z-10 truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-2">
          {!isCollapsed && (
            <div className="rounded-xl bg-gradient-to-br from-zinc-100 to-zinc-50 dark:from-zinc-900/90 dark:to-zinc-900/50 p-3 border border-zinc-200/80 dark:border-zinc-800">
              <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="flex items-center gap-1.5 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-cyan-500" /> Mar 20, 2027
                </span>
                <span className="font-mono font-bold text-violet-500 dark:text-violet-400 bg-violet-500/10 px-1.5 py-0.5 rounded">
                  T-{daysUntilEvent}d
                </span>
              </div>
              <div className="text-[11px] text-zinc-700 dark:text-zinc-300 mt-1.5 font-medium truncate">
                Organizer: Rameshwar Chate
              </div>
            </div>
          )}

          <button
            onClick={onBackToLanding}
            title="View Landing Page"
            className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-800 transition`}
          >
            <Home className="w-3.5 h-3.5 text-violet-400" /> {!isCollapsed && 'Landing Page'}
          </button>

          <div className={`flex items-center gap-1.5 ${isCollapsed ? 'flex-col' : ''}`}>
            <a
              href="/api/export/report"
              title="Download Report"
              className="flex-1 w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200/80 dark:border-zinc-700/60 transition"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" /> {!isCollapsed && 'Report'}
            </a>
            <button
              onClick={handleReset}
              disabled={resetting}
              title="Reset simulation"
              className="w-full sm:w-auto flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg text-[11px] font-medium bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20 transition disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} /> {!isCollapsed && 'Reset'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-zinc-50 dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 relative overflow-x-clip bg-grid-subtle">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-44 -left-44 w-[480px] h-[480px] bg-violet-600/10 rounded-full blur-[110px]" />
        <div className="absolute top-1/3 -right-32 w-[400px] h-[400px] bg-cyan-500/10 rounded-full blur-[110px]" />
      </div>

      {/* Desktop & Tablet Sidebar */}
      <aside
        className={`hidden md:block shrink-0 border-r border-zinc-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-[#0B0B0F]/95 backdrop-blur-2xl z-20 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative w-64 max-w-[82vw] bg-white dark:bg-[#0C0C10] h-full border-r border-zinc-200 dark:border-zinc-800 z-10"
            >
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="absolute top-4 right-3 p-1.5 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
              {renderSidebar(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-[#09090B]/80 backdrop-blur-2xl sticky top-0 z-30 px-4 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 max-w-md relative">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="md:hidden p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Global Search */}
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pages, agents, or tasks..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-zinc-100/80 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 text-xs focus:outline-none focus:border-violet-500/60"
              />
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-9 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl py-1.5 z-50">
                  {searchResults.map((r) => (
                    <button
                      key={r.label}
                      onClick={() => {
                        onNavigate(r.page);
                        setSearchQuery('');
                      }}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-violet-500/10 flex items-center justify-between"
                    >
                      <span>{r.label}</span>
                      <span className="text-[10px] font-mono text-cyan-400">{r.category}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                modeInfo.liveAI
                  ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
                  : 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${modeInfo.liveAI ? 'bg-emerald-500' : 'bg-cyan-400 animate-pulse'}`} />
              {modeInfo.modeLabel}
            </span>

            {/* Notification Center */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                aria-label="Notifications"
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 relative transition"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-violet-600 text-[9px] font-bold text-white flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-10 w-80 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl p-3 z-50 space-y-2">
                  <div className="text-xs font-semibold flex items-center justify-between">
                    <span>Notification Center</span>
                    <button onClick={() => setNotifOpen(false)} className="text-zinc-400 hover:text-white text-[11px]">Close</button>
                  </div>
                  <div className="space-y-1.5 max-h-60 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          onNavigate(n.page);
                          setNotifOpen(false);
                        }}
                        className="w-full text-left p-2 rounded-lg bg-zinc-100/80 dark:bg-zinc-950 hover:bg-violet-500/10 text-[11px] transition"
                      >
                        {n.text}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <a
              href="/api/export/json"
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              JSON
            </a>
            <a
              href="/api/export/csv"
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              CSV
            </a>

            <button
              onClick={() => setDark(!dark)}
              aria-label="Toggle theme"
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-violet-600" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
