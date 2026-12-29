import { Router, Request, Response } from 'express';
import { getDb, resetDatabase } from './db.js';
import {
  advanceSimulationPhase,
  isLiveAIConfigured,
  runSingleAgent,
  triggerScenario,
  verifyCurrentPhase,
} from './agents.js';
import { executeSequenceStep, SIMULATION_SEQUENCE } from './sequence.js';

export const router = Router();

function parseAgent(row: any) {
  return {
    ...row,
    read_permissions: JSON.parse(row.read_permissions || '[]'),
    write_permissions: JSON.parse(row.write_permissions || '[]'),
    triggers: JSON.parse(row.triggers || '[]'),
  };
}

function parseLog(row: any) {
  return {
    ...row,
    read_keys: JSON.parse(row.read_keys || '[]'),
    write_keys: JSON.parse(row.write_keys || '[]'),
  };
}

function parseTask(row: any) {
  return {
    ...row,
    depends_on: JSON.parse(row.depends_on || '[]'),
    requires_approval: Boolean(row.requires_approval),
  };
}

router.get('/health', (_req: Request, res: Response) => {
  const liveAI = isLiveAIConfigured();
  res.json({
    ok: true,
    liveAI,
    mode: liveAI ? 'live_ai' : 'simulation',
    modeLabel: liveAI ? 'Live AI Mode (API Key Active)' : 'Deterministic Simulation Mode',
  });
});

router.get('/overview', (_req: Request, res: Response) => {
  const db = getDb();
  const stateRow = db.prepare('SELECT * FROM event_state WHERE id = 1').get() as any;
  const eventState = {
    ...stateRow,
    phase_verified: Boolean(stateRow.phase_verified),
    conflicts: JSON.parse(stateRow.conflicts || '[]'),
  };

  const totalRegistrations = (db.prepare('SELECT COUNT(*) as c FROM attendees').get() as any).c;
  const checkedInCount = (db.prepare('SELECT COUNT(*) as c FROM attendees WHERE checked_in = 1').get() as any).c;
  const budgetSummary = db.prepare('SELECT SUM(allocated) as allocated, SUM(spent) as spent FROM budget_items').get() as any;
  const agents = (db.prepare('SELECT * FROM agents').all() as any[]).map(parseAgent);
  const tasks = (db.prepare('SELECT * FROM board_tasks ORDER BY updated_at DESC').all() as any[]).map(parseTask);
  const recentLogs = (db.prepare('SELECT * FROM agent_logs ORDER BY id DESC LIMIT 12').all() as any[]).map(parseLog);
  const metrics = db.prepare('SELECT * FROM simulation_metrics WHERE id = 1').get() as any;

  res.json({
    eventState,
    totalRegistrations,
    checkedInCount,
    budgetAllocated: budgetSummary.allocated || 0,
    budgetSpent: budgetSummary.spent || 0,
    activeAgentsCount: agents.filter((a) => a.status !== 'paused' && a.status !== 'error').length,
    completedTasksCount: tasks.filter((t) => t.status === 'verified').length,
    totalTasksCount: tasks.length,
    agents,
    tasks,
    recentLogs,
    metrics: {
      ...metrics,
      scenarios_triggered: JSON.parse(metrics?.scenarios_triggered || '[]'),
    },
  });
});

router.get('/agents', (_req: Request, res: Response) => {
  const db = getDb();
  const agents = (db.prepare('SELECT * FROM agents').all() as any[]).map(parseAgent);
  const logs = (db.prepare('SELECT * FROM agent_logs ORDER BY id DESC LIMIT 100').all() as any[]).map(parseLog);
  res.json({ agents, logs });
});

router.get('/agents/logs', (_req: Request, res: Response) => {
  const db = getDb();
  const logs = (db.prepare('SELECT * FROM agent_logs ORDER BY id ASC').all() as any[]).map(parseLog);
  res.json({ logs });
});

router.post('/agents/:id/run', async (req: Request, res: Response) => {
  try {
    const result = await runSingleAgent(String(req.params.id), req.body?.trigger || 'manual_run');
    res.json({ ok: true, result });
  } catch (err: any) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

router.post('/agents/:id/pause', (req: Request, res: Response) => {
  const db = getDb();
  db.prepare("UPDATE agents SET status = 'paused' WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

router.post('/agents/:id/resume', (req: Request, res: Response) => {
  const db = getDb();
  db.prepare("UPDATE agents SET status = 'idle', error_message = NULL WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

router.post('/agents/:id/retry', async (req: Request, res: Response) => {
  try {
    const db = getDb();
    db.prepare("UPDATE agents SET status = 'idle', error_message = NULL WHERE id = ?").run(req.params.id);
    const result = await runSingleAgent(String(req.params.id), 'retry_execution');
    res.json({ ok: true, result });
  } catch (err: any) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

router.patch('/agents/:id/config', (req: Request, res: Response) => {
  const db = getDb();
  const { model, system_instructions } = req.body;
  if (model) {
    db.prepare('UPDATE agents SET model = ? WHERE id = ?').run(model, req.params.id);
  }
  if (typeof system_instructions === 'string') {
    db.prepare('UPDATE agents SET system_instructions = ? WHERE id = ?').run(system_instructions, req.params.id);
  }
  const updated = db.prepare('SELECT * FROM agents WHERE id = ?').get(req.params.id);
  res.json({ ok: true, agent: parseAgent(updated) });
});

router.get('/board', (_req: Request, res: Response) => {
  const db = getDb();
  const stateRow = db.prepare('SELECT * FROM event_state WHERE id = 1').get() as any;
  const tasks = (db.prepare('SELECT * FROM board_tasks ORDER BY phase ASC, updated_at DESC').all() as any[]).map(parseTask);
  const versions = db.prepare('SELECT * FROM board_versions ORDER BY version DESC LIMIT 30').all();
  res.json({
    eventState: {
      ...stateRow,
      phase_verified: Boolean(stateRow.phase_verified),
      conflicts: JSON.parse(stateRow.conflicts || '[]'),
    },
    tasks,
    versions,
  });
});

router.post('/board/tasks', (req: Request, res: Response) => {
  const db = getDb();
  const { title, description, assigned_agent, priority = 'medium', phase = 1, requires_approval = false } = req.body;
  const id = `task-${Date.now()}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO board_tasks (id, title, description, assigned_agent, status, priority, phase, depends_on, requires_approval, approval_status, approval_reason, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?)
  `).run(
    id,
    title,
    description || '',
    assigned_agent || 'coordinator',
    requires_approval ? 'awaiting_approval' : 'backlog',
    priority,
    phase,
    requires_approval ? 1 : 0,
    requires_approval ? 'pending' : 'none',
    requires_approval ? 'Organizer sign-off requested' : null,
    now
  );
  res.json({ ok: true, id });
});

router.patch('/board/tasks/:id', (req: Request, res: Response) => {
  const db = getDb();
  const { status, approval_action } = req.body;
  const now = new Date().toISOString();
  const task = db.prepare('SELECT * FROM board_tasks WHERE id = ?').get(req.params.id) as any;
  if (!task) return res.status(404).json({ error: 'Task not found' });

  if (approval_action === 'approve') {
    db.prepare("UPDATE board_tasks SET approval_status = 'approved', status = 'verified', updated_at = ? WHERE id = ?").run(now, req.params.id);

    // If it's a budget reallocation approval, rebalance overspend
    if (task.title.toLowerCase().includes('budget')) {
      db.prepare("UPDATE budget_items SET spent = 68000, status = 'approved' WHERE id = 'b-1'").run();
      const stateRow = db.prepare('SELECT conflicts FROM event_state WHERE id = 1').get() as any;
      const conflicts = JSON.parse(stateRow.conflicts || '[]').map((c: any) =>
        c.type === 'budget' ? { ...c, resolved: true } : c
      );
      db.prepare('UPDATE event_state SET conflicts = ? WHERE id = 1').run(JSON.stringify(conflicts));
    }
    if (task.title.toLowerCase().includes('hall upgrade')) {
      // Trigger venue room change automatically upon human approval!
      triggerScenario('venue_room_change');
    }
  } else if (approval_action === 'reject') {
    db.prepare("UPDATE board_tasks SET approval_status = 'rejected', status = 'backlog', updated_at = ? WHERE id = ?").run(now, req.params.id);
  } else if (status) {
    db.prepare('UPDATE board_tasks SET status = ?, updated_at = ? WHERE id = ?').run(status, now, req.params.id);
  }

  res.json({ ok: true });
});

router.post('/board/conflicts/:id/resolve', (req: Request, res: Response) => {
  const db = getDb();
  const stateRow = db.prepare('SELECT conflicts FROM event_state WHERE id = 1').get() as any;
  const conflicts = JSON.parse(stateRow.conflicts || '[]').map((c: any) =>
    c.id === req.params.id ? { ...c, resolved: true } : c
  );
  db.prepare('UPDATE event_state SET conflicts = ? WHERE id = 1').run(JSON.stringify(conflicts));
  db.prepare('UPDATE simulation_metrics SET errors_prevented = errors_prevented + 1 WHERE id = 1').run();
  res.json({ ok: true });
});

router.get('/simulation/sequence', (_req: Request, res: Response) => {
  res.json({ steps: SIMULATION_SEQUENCE });
});

router.post('/simulation/sequence-step', async (req: Request, res: Response) => {
  try {
    const stepIndex = Number(req.body?.stepIndex ?? 0);
    const result = await executeSequenceStep(stepIndex);
    res.json({ ok: true, ...result });
  } catch (err: any) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

router.post('/simulation/verify', async (_req: Request, res: Response) => {
  const result = await verifyCurrentPhase();
  res.json(result);
});

router.post('/simulation/advance', async (_req: Request, res: Response) => {
  const result = await advanceSimulationPhase();
  res.json(result);
});

router.post('/simulation/scenario', async (req: Request, res: Response) => {
  try {
    const { scenario } = req.body;
    const result = await triggerScenario(scenario);
    res.json({ ok: true, ...result });
  } catch (err: any) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

router.post('/simulation/reset', (_req: Request, res: Response) => {
  resetDatabase();
  res.json({ ok: true, message: 'Simulation reset to Phase 1 baseline.' });
});

router.get('/budget', (_req: Request, res: Response) => {
  const db = getDb();
  const state = db.prepare('SELECT total_budget FROM event_state WHERE id = 1').get() as any;
  const items = (db.prepare('SELECT * FROM budget_items').all() as any[]).map((b) => ({
    ...b,
    requires_approval: Boolean(b.requires_approval),
    approved: Boolean(b.approved),
  }));
  res.json({ totalBudget: state.total_budget, items });
});

router.post('/budget', (req: Request, res: Response) => {
  const db = getDb();
  const { category, description, allocated, spent, owner_agent = 'budget' } = req.body;
  const id = `b-${Date.now()}`;
  const status = Number(spent) > Number(allocated) ? 'overspent' : 'planned';
  db.prepare(`
    INSERT INTO budget_items (id, category, description, allocated, spent, status, owner_agent, requires_approval, approved)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0)
  `).run(id, category, description, Number(allocated), Number(spent), status, owner_agent);
  res.json({ ok: true, id });
});

router.patch('/budget/:id', (req: Request, res: Response) => {
  const db = getDb();
  const { approved, spent } = req.body;
  if (typeof approved === 'boolean') {
    db.prepare("UPDATE budget_items SET approved = ?, status = CASE WHEN ? = 1 THEN 'approved' ELSE status END WHERE id = ?").run(
      approved ? 1 : 0,
      approved ? 1 : 0,
      req.params.id
    );
  }
  if (typeof spent === 'number') {
    db.prepare('UPDATE budget_items SET spent = ? WHERE id = ?').run(spent, req.params.id);
  }
  res.json({ ok: true });
});

router.get('/marketing', (_req: Request, res: Response) => {
  const db = getDb();
  const assets = db.prepare('SELECT * FROM marketing_assets ORDER BY updated_at DESC').all();
  const state = db.prepare('SELECT event_name, location, venue_room, event_date, keynote_speaker, organizer FROM event_state WHERE id = 1').get();
  res.json({ assets, eventInfo: state });
});

router.post('/marketing/generate', (req: Request, res: Response) => {
  const db = getDb();
  const { type, title, channel } = req.body;
  const state = db.prepare('SELECT * FROM event_state WHERE id = 1').get() as any;
  const now = new Date().toISOString();

  let content = '';
  if (type === 'flyer') {
    content = `${state.event_name} | ${state.event_date} | ${state.venue_room}, ${state.location} | Keynote: ${state.keynote_speaker} | 200+ Builders, Founders & Investors | Hosted by ${state.organizer}`;
  } else if (type === 'social') {
    content = `Pune AI builders! Join us on ${state.event_date} at ${state.venue_room} for ${state.event_name}. Featuring keynote by ${state.keynote_speaker}. Limited seats—register now! #PuneAI #NEXUS2027`;
  } else if (type === 'invitation') {
    content = `Dear Innovator,\n\nYou are invited to ${state.event_name} on ${state.event_date} at ${state.venue_room}, ${state.location}.\nKeynote: ${state.keynote_speaker}.\n\nBest regards,\n${state.organizer}`;
  } else {
    content = `Reminder: ${state.event_name} starts at 08:30 AM IST on ${state.event_date} at ${state.venue_room}, ${state.location}. Bring your QR pass for express check-in!`;
  }

  const id = `mkt-${Date.now()}`;
  db.prepare(`
    INSERT INTO marketing_assets (id, type, title, channel, content, status, updated_at)
    VALUES (?, ?, ?, ?, ?, 'awaiting_approval', ?)
  `).run(id, type, title || `Generated ${type} draft`, channel || 'Multi-channel', content, now);

  res.json({ ok: true, id });
});

router.patch('/marketing/:id', (req: Request, res: Response) => {
  const db = getDb();
  const { status, content } = req.body;
  const now = new Date().toISOString();
  if (status) {
    db.prepare('UPDATE marketing_assets SET status = ?, updated_at = ? WHERE id = ?').run(status, now, req.params.id);
  }
  if (typeof content === 'string') {
    db.prepare('UPDATE marketing_assets SET content = ?, updated_at = ? WHERE id = ?').run(content, now, req.params.id);
  }
  res.json({ ok: true });
});

router.get('/attendees', (_req: Request, res: Response) => {
  const db = getDb();
  const attendees = (db.prepare('SELECT * FROM attendees ORDER BY registered_at DESC').all() as any[]).map((a) => ({
    ...a,
    checked_in: Boolean(a.checked_in),
  }));
  res.json({ attendees });
});

router.post('/attendees', (req: Request, res: Response) => {
  const db = getDb();
  const { name, email, role, organization, dietary, ticket_type = 'General' } = req.body;
  const id = `att-${Date.now()}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO attendees (id, name, email, role, organization, dietary, checked_in, registered_at, ticket_type)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(id, name, email, role, organization || 'Independent', dietary || 'Standard', now, ticket_type);
  res.json({ ok: true, id });
});

router.patch('/attendees/:id/checkin', (req: Request, res: Response) => {
  const db = getDb();
  const { checked_in } = req.body;
  db.prepare('UPDATE attendees SET checked_in = ? WHERE id = ?').run(checked_in ? 1 : 0, req.params.id);
  res.json({ ok: true });
});

router.get('/event-night', (_req: Request, res: Response) => {
  const db = getDb();
  const schedule = db.prepare('SELECT * FROM schedule_items').all();
  const issues = db.prepare('SELECT * FROM event_issues ORDER BY created_at DESC').all();
  const totalAttendees = (db.prepare('SELECT COUNT(*) as c FROM attendees').get() as any).c;
  const checkedIn = (db.prepare('SELECT COUNT(*) as c FROM attendees WHERE checked_in = 1').get() as any).c;
  const logs = (db.prepare('SELECT * FROM agent_logs ORDER BY id DESC LIMIT 15').all() as any[]).map(parseLog);
  const state = db.prepare('SELECT * FROM event_state WHERE id = 1').get() as any;

  res.json({
    schedule,
    issues,
    totalAttendees,
    checkedIn,
    logs,
    currentPhase: state.current_phase,
    venueRoom: state.venue_room,
  });
});

router.post('/event-night/issues', (req: Request, res: Response) => {
  const db = getDb();
  const { title, severity = 'medium', assigned_agent = 'coordinator' } = req.body;
  const id = `iss-${Date.now()}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO event_issues (id, title, severity, assigned_agent, status, resolution, created_at)
    VALUES (?, ?, ?, ?, 'open', NULL, ?)
  `).run(id, title, severity, assigned_agent, now);
  res.json({ ok: true, id });
});

router.patch('/event-night/issues/:id', (req: Request, res: Response) => {
  const db = getDb();
  const { status, resolution } = req.body;
  db.prepare('UPDATE event_issues SET status = ?, resolution = ? WHERE id = ?').run(status, resolution || 'Resolved by agent team', req.params.id);
  res.json({ ok: true });
});

router.patch('/event-night/schedule/:id', (req: Request, res: Response) => {
  const db = getDb();
  const { status } = req.body;
  db.prepare('UPDATE schedule_items SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ ok: true });
});

router.get('/analytics', (_req: Request, res: Response) => {
  const db = getDb();
  const metrics = db.prepare('SELECT * FROM simulation_metrics WHERE id = 1').get() as any;
  const tasks = db.prepare('SELECT * FROM board_tasks').all() as any[];
  const state = db.prepare('SELECT * FROM event_state WHERE id = 1').get() as any;
  const budget = db.prepare('SELECT SUM(spent) as spent FROM budget_items').get() as any;
  const logs = db.prepare('SELECT * FROM agent_logs ORDER BY id ASC').all() as any[];

  const totalLogs = logs.length;
  const handoffLogs = logs.filter((l) => String(l.trigger_event).includes('handoff') || String(l.trigger_event).includes('sim_seq')).length;
  const verifiedTasks = tasks.filter((t) => t.status === 'verified').length;
  const completionRate = tasks.length > 0 ? Math.round((verifiedTasks / tasks.length) * 100) : 0;
  const budgetUtilization = state.total_budget > 0 ? Math.round(((budget.spent || 0) / state.total_budget) * 100) : 0;

  const conflicts = JSON.parse(state.conflicts || '[]') as any[];
  const unresolvedConflicts = conflicts.filter((c) => !c.resolved).length;
  const errorsDetected = (metrics?.errors_prevented || 0) + logs.filter((l) => l.status === 'pending_approval' || l.status === 'error').length;
  const stalePrevented = metrics?.stale_incidents_prevented || 0;

  // Information accuracy calculated from actual board consistency & resolved conflicts
  const infoAccuracy = totalLogs === 0
    ? 0
    : Math.max(0, Math.min(100, Math.round(100 - unresolvedConflicts * 15 - (state.phase_verified ? 0 : 4))));

  // Uncoordinated baseline derived dynamically from actual disruptions & handoffs that would be missed without Shared Board
  const missedSyncs = Math.max(1, handoffLogs);
  const uncoordinatedAccuracy = Math.max(22, Math.round(100 - missedSyncs * 6));
  const uncoordinatedBudgetUtil = Math.min(165, budgetUtilization + Math.round(missedSyncs * 2.5));
  const uncoordinatedCompletion = Math.max(25, Math.round(completionRate * 0.55));

  const coordinated = {
    infoAccuracy,
    totalHandoffs: Math.max(metrics?.total_handoffs || 0, handoffLogs),
    errorsDetected,
    budgetUtilization,
    taskCompletionRate: completionRate,
    staleInfoIncidents: unresolvedConflicts,
  };

  const baseline = {
    infoAccuracy: uncoordinatedAccuracy,
    totalHandoffs: 0,
    errorsDetected: 0,
    budgetUtilization: uncoordinatedBudgetUtil,
    taskCompletionRate: uncoordinatedCompletion,
    staleInfoIncidents: stalePrevented + missedSyncs,
  };

  res.json({
    coordinated,
    baseline,
    scenariosTriggered: JSON.parse(metrics?.scenarios_triggered || '[]').length,
    logsCount: totalLogs,
    boardVersion: state.version,
  });
});

router.get('/export/json', (_req: Request, res: Response) => {
  const db = getDb();
  const payload = {
    exportedAt: new Date().toISOString(),
    eventState: db.prepare('SELECT * FROM event_state WHERE id = 1').get(),
    agents: db.prepare('SELECT * FROM agents').all(),
    tasks: db.prepare('SELECT * FROM board_tasks').all(),
    budget: db.prepare('SELECT * FROM budget_items').all(),
    attendees: db.prepare('SELECT * FROM attendees').all(),
    logs: db.prepare('SELECT * FROM agent_logs').all(),
  };
  res.setHeader('Content-Disposition', 'attachment; filename="nexus-2027-export.json"');
  res.json(payload);
});

router.get('/export/csv', (_req: Request, res: Response) => {
  const db = getDb();
  const attendees = db.prepare('SELECT id, name, email, role, organization, dietary, ticket_type, checked_in, registered_at FROM attendees').all() as any[];
  const header = 'id,name,email,role,organization,dietary,ticket_type,checked_in,registered_at\n';
  const rows = attendees
    .map((a) =>
      [a.id, a.name, a.email, a.role, a.organization, a.dietary, a.ticket_type, a.checked_in ? 'Yes' : 'No', a.registered_at]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="nexus-2027-attendees.csv"');
  res.send(header + rows);
});

router.get('/export/report', (_req: Request, res: Response) => {
  const db = getDb();
  const state = db.prepare('SELECT * FROM event_state WHERE id = 1').get() as any;
  const attendeeCount = (db.prepare('SELECT COUNT(*) as c FROM attendees').get() as any).c;
  const checkedIn = (db.prepare('SELECT COUNT(*) as c FROM attendees WHERE checked_in = 1').get() as any).c;
  const budget = db.prepare('SELECT SUM(allocated) as allocated, SUM(spent) as spent FROM budget_items').get() as any;
  const tasks = db.prepare('SELECT * FROM board_tasks').all() as any[];
  const metrics = db.prepare('SELECT * FROM simulation_metrics WHERE id = 1').get() as any;

  const md = `# NEXUS — AI Startup & Innovation Summit 2027
**Event Summary & Agent Handoff Report**

- **Location:** ${state.venue_room}, ${state.location}
- **Date:** ${state.event_date}
- **Organizer:** ${state.organizer}
- **Current Phase:** Phase ${state.current_phase} of 4 (${state.phase_verified ? 'Verified by Quality Checker' : 'Pending Verification'})
- **Shared Board Version:** v${state.version}

## Key Metrics
- **Registered Attendees:** ${attendeeCount} (Checked-in: ${checkedIn})
- **Venue Capacity:** ${state.venue_capacity}
- **Budget Spent:** INR ${(budget.spent || 0).toLocaleString('en-IN')} / INR ${state.total_budget.toLocaleString('en-IN')}
- **Keynote Speaker:** ${state.keynote_speaker} (${state.speaker_status})
- **Catering Headcount:** ${state.catering_headcount} (${state.catering_dietary_notes})
- **Total Agent Handoffs:** ${metrics?.total_handoffs || 0}
- **Errors Prevented by Quality Checker & Guardrails:** ${metrics?.errors_prevented || 0}

## Task Completion (${tasks.filter((t) => t.status === 'verified').length}/${tasks.length} Verified)
${tasks.map((t) => `- [${t.status === 'verified' ? 'x' : ' '}] **${t.title}** (${t.assigned_agent} — ${t.status})`).join('\n')}
`;

  res.setHeader('Content-Type', 'text/markdown');
  res.setHeader('Content-Disposition', 'attachment; filename="nexus-2027-summary-report.md"');
  res.send(md);
});
