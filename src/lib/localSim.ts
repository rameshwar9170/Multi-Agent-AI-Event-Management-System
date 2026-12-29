// In-browser localStorage-backed fallback engine when deployed statically (e.g. Vercel without a separate backend host)
const STORAGE_KEY = 'nexus_2027_sim_state_v1';

function createInitialState() {
  const now = new Date().toISOString();
  const firstNames = ['Aarav', 'Vivaan', 'Aditya', 'Arjun', 'Ananya', 'Diya', 'Riya', 'Rohan', 'Siddharth', 'Neha', 'Vikram', 'Sneha'];
  const lastNames = ['Deshmukh', 'Kulkarni', 'Joshi', 'Patil', 'Sharma', 'Nair', 'Iyer', 'Mehta'];
  const orgs = ['PuneAI Labs', 'Sarvam Tech', 'Persistent Systems', 'COEP Tech', 'Bajaj Finserv AI', 'Peak XV Scout'];
  const roles = ['Developer', 'Founder', 'Investor', 'Student'] as const;
  const diets = ['Standard', 'Vegetarian', 'Vegan', 'Jain', 'Gluten-Free'] as const;

  const attendees = Array.from({ length: 60 }, (_, idx) => {
    const i = idx + 1;
    const fn = firstNames[(i * 7) % firstNames.length];
    const ln = lastNames[(i * 11) % lastNames.length];
    const role = roles[i % 4];
    return {
      id: `att-${i}`,
      name: `${fn} ${ln}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@example.in`,
      role,
      organization: orgs[i % orgs.length],
      dietary: diets[i % 5],
      checked_in: false,
      registered_at: now,
      ticket_type: role === 'Investor' ? 'VIP' : role === 'Student' ? 'Student' : 'General',
    };
  });

  return {
    eventState: {
      id: 1,
      version: 1,
      event_name: 'AI Startup & Innovation Summit 2027',
      location: 'Pune, India',
      venue_room: 'Balewadi Tech Hub — Hall B',
      venue_capacity: 180,
      event_date: '2027-03-20',
      organizer: 'Rameshwar Chate',
      expected_attendees: 200,
      total_budget: 200000,
      current_phase: 1,
      phase_verified: false,
      keynote_speaker: 'Dr. Aarav Kulkarni (Founder, BharatLLM)',
      speaker_status: 'confirmed',
      catering_headcount: 160,
      catering_dietary_notes: 'Standard: 85, Vegetarian: 45, Vegan: 15, Jain: 10, Gluten-Free: 5',
      conflicts: [] as any[],
      updated_at: now,
    },
    agents: [
      { id: 'coordinator', name: 'Coordinator Agent', role: 'Orchestration & Delegation', description: 'Coordinates all 7 specialist agents and resolves conflicts.', system_instructions: 'Coordinate NEXUS 2027 in Pune.', model: 'gemini-2.5-flash', read_permissions: ['event_state', 'board_tasks'], write_permissions: ['board_tasks'], triggers: ['phase_start', 'conflict_detected'], status: 'idle', last_run_at: now, tasks_completed: 2, error_message: null, color: '#8B5CF6' },
      { id: 'venue', name: 'Venue Management Agent', role: 'Logistics & Capacity', description: 'Manages room assignments and seating capacity.', system_instructions: 'Ensure capacity >= attendees.', model: 'gemini-2.5-flash', read_permissions: ['event_state', 'attendees'], write_permissions: ['event_state.venue_room'], triggers: ['registration_surge', 'venue_room_change'], status: 'idle', last_run_at: now, tasks_completed: 1, error_message: null, color: '#06B6D4' },
      { id: 'marketing', name: 'Marketing & Promotion Agent', role: 'Flyers, Social & Comms', description: 'Generates flyers, social copy, and invitations.', system_instructions: 'Hold external sends for human approval.', model: 'gpt-4o', read_permissions: ['event_state'], write_permissions: ['marketing_assets'], triggers: ['venue_room_change', 'speaker_cancellation'], status: 'idle', last_run_at: now, tasks_completed: 2, error_message: null, color: '#EC4899' },
      { id: 'registration', name: 'Registration Agent', role: 'Attendee Pipeline & Check-in', description: 'Tracks registrations and event-day check-ins.', system_instructions: 'Monitor velocity toward 200 seats.', model: 'gemini-2.5-flash', read_permissions: ['event_state', 'attendees'], write_permissions: ['attendees'], triggers: ['registration_surge'], status: 'idle', last_run_at: now, tasks_completed: 2, error_message: null, color: '#10B981' },
      { id: 'catering', name: 'Catering Agent', role: 'Menu & Dietary Sync', description: 'Syncs meal headcounts and dietary splits.', system_instructions: 'Align meals with confirmed attendees.', model: 'claude-3-5-sonnet', read_permissions: ['event_state', 'attendees'], write_permissions: ['event_state.catering_headcount'], triggers: ['catering_change'], status: 'idle', last_run_at: now, tasks_completed: 1, error_message: null, color: '#F59E0B' },
      { id: 'budget', name: 'Budget Management Agent', role: 'INR 200,000 Guardrail', description: 'Enforces INR 200,000 budget cap.', system_instructions: 'Flag overspend immediately.', model: 'gpt-4o', read_permissions: ['event_state', 'budget_items'], write_permissions: ['budget_items'], triggers: ['budget_exceeded'], status: 'idle', last_run_at: now, tasks_completed: 1, error_message: null, color: '#3B82F6' },
      { id: 'followup', name: 'Follow-up Agent', role: 'Speaker & Post-Event Ops', description: 'Handles speaker replacements and thank-you packs.', system_instructions: 'Hold emails at approval gate.', model: 'claude-3-5-sonnet', read_permissions: ['event_state'], write_permissions: ['marketing_assets'], triggers: ['speaker_cancellation', 'phase_4_init'], status: 'idle', last_run_at: now, tasks_completed: 1, error_message: null, color: '#6366F1' },
      { id: 'quality', name: 'Quality Checker Agent', role: 'Phase Gate & Verification', description: 'Audits consistency before phase transitions.', system_instructions: 'Block advancement if conflicts exist.', model: 'gemini-2.5-flash', read_permissions: ['event_state', 'board_tasks', 'budget_items'], write_permissions: ['event_state.phase_verified'], triggers: ['verify_phase'], status: 'idle', last_run_at: now, tasks_completed: 1, error_message: null, color: '#14B8A6' },
    ],
    tasks: [
      { id: 'task-1', title: 'Lock Balewadi Tech Hub Hall B Hold', description: 'Confirm initial 180-seat venue hold.', assigned_agent: 'venue', status: 'verified', priority: 'high', phase: 1, depends_on: [], requires_approval: true, approval_status: 'approved', approval_reason: 'Venue contract sign-off', updated_at: now },
      { id: 'task-2', title: 'Publish Summit Launch Flyer & Social Copy', description: 'Generate launch flyer and LinkedIn post.', assigned_agent: 'marketing', status: 'verified', priority: 'high', phase: 1, depends_on: ['task-1'], requires_approval: false, approval_status: 'none', approval_reason: null, updated_at: now },
      { id: 'task-3', title: 'Open Attendee Registration & Dietary Intake', description: 'Track Developer, Founder, Investor, Student signups.', assigned_agent: 'registration', status: 'in_progress', priority: 'high', phase: 1, depends_on: ['task-2'], requires_approval: false, approval_status: 'none', approval_reason: null, updated_at: now },
      { id: 'task-4', title: 'Approve Initial INR 200,000 Budget Allocation', description: 'Distribute budget across 6 categories.', assigned_agent: 'budget', status: 'verified', priority: 'critical', phase: 1, depends_on: ['task-1'], requires_approval: true, approval_status: 'approved', approval_reason: 'Organizer baseline sign-off', updated_at: now },
      { id: 'task-5', title: 'Draft VIP & Investor Invitation Emails', description: 'Prepare personalized invites for Pune founders.', assigned_agent: 'marketing', status: 'awaiting_approval', priority: 'medium', phase: 2, depends_on: ['task-3'], requires_approval: true, approval_status: 'pending', approval_reason: 'External email requires human approval', updated_at: now },
    ],
    versions: [
      { id: 1, version: 1, author_agent: 'Coordinator Agent', summary: 'Initial Phase 1 baseline: Balewadi Tech Hub Hall B (180 cap), INR 200,000 budget.', state_snapshot: '{}', created_at: now },
    ],
    budgetItems: [
      { id: 'b-1', category: 'Venue & Hall Rental', description: 'Balewadi Tech Hub — Hall B', allocated: 65000, spent: 65000, status: 'approved', owner_agent: 'venue', requires_approval: true, approved: true },
      { id: 'b-2', category: 'Catering & Refreshments', description: 'Lunch & Dietary Trays', allocated: 55000, spent: 48000, status: 'planned', owner_agent: 'catering', requires_approval: true, approved: true },
      { id: 'b-3', category: 'AV, Stage & Streaming', description: '4K LED Wall & Mics', allocated: 32000, spent: 30000, status: 'approved', owner_agent: 'venue', requires_approval: false, approved: true },
      { id: 'b-4', category: 'Marketing & Print', description: 'Ads & Standees', allocated: 18000, spent: 14500, status: 'approved', owner_agent: 'marketing', requires_approval: false, approved: true },
      { id: 'b-5', category: 'Speaker Travel', description: 'Accommodation', allocated: 15000, spent: 12000, status: 'planned', owner_agent: 'followup', requires_approval: false, approved: true },
      { id: 'b-6', category: 'Contingency Reserve', description: 'Emergency Buffer', allocated: 15000, spent: 0, status: 'planned', owner_agent: 'budget', requires_approval: true, approved: true },
    ],
    attendees,
    marketingAssets: [
      { id: 'mkt-1', type: 'flyer', title: 'NEXUS 2027 Official Summit Flyer', channel: 'Print & Digital', content: 'NEXUS — AI Startup & Innovation Summit 2027 | March 20, 2027 | Balewadi Tech Hub — Hall B, Pune', status: 'approved', updated_at: now },
      { id: 'mkt-2', type: 'social', title: 'LinkedIn Launch Announcement', channel: 'LinkedIn', content: 'Pune AI builders & founders: join us March 20, 2027 for NEXUS 2027!', status: 'approved', updated_at: now },
      { id: 'mkt-3', type: 'invitation', title: 'VIP Investor Invitation', channel: 'Email', content: 'Dear Partner, You are invited to NEXUS 2027 in Pune on March 20, 2027.', status: 'awaiting_approval', updated_at: now },
    ],
    schedule: [
      { id: 'sch-1', time: '08:30 AM', title: 'Registration & Breakfast', speaker: 'Registration Team', room: 'Main Atrium', status: 'upcoming' },
      { id: 'sch-2', time: '09:30 AM', title: 'Opening Keynote: Agentic AI in India', speaker: 'Dr. Aarav Kulkarni', room: 'Balewadi Tech Hub — Hall B', status: 'upcoming' },
      { id: 'sch-3', time: '11:00 AM', title: 'Founder Panel: Prototype to 10Cr ARR', speaker: 'Pune Founders Panel', room: 'Balewadi Tech Hub — Hall B', status: 'upcoming' },
      { id: 'sch-4', time: '02:30 PM', title: 'Live Agent Handoffs Workshop', speaker: 'Rameshwar Chate', room: 'Balewadi Tech Hub — Hall B', status: 'upcoming' },
    ],
    issues: [] as any[],
    logs: [
      { id: 1, agent_id: 'coordinator', agent_name: 'Coordinator Agent', phase: 1, trigger_event: 'phase_1_init', input_payload: '{"budget":200000}', output_payload: '{"action":"Initialized Phase 1 and delegated venue, budget & marketing tasks."}', read_keys: ['event_state'], write_keys: ['board_tasks'], execution_mode: 'simulation', status: 'success', duration_ms: 140, created_at: now },
      { id: 2, agent_id: 'venue', agent_name: 'Venue Management Agent', phase: 1, trigger_event: 'task_delegated:task-1', input_payload: '{"capacity":180}', output_payload: '{"action":"Locked Balewadi Tech Hub — Hall B (180 cap)."}', read_keys: ['event_state'], write_keys: ['event_state.venue_room'], execution_mode: 'simulation', status: 'success', duration_ms: 185, created_at: now },
    ],
    handoffs: 4,
    errorsPrevented: 1,
    stalePrevented: 2,
  };
}

function getState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const init = createInitialState();
  saveState(init);
  return init;
}

function saveState(s: any) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

const SEQUENCE = [
  { stepIndex: 0, totalSteps: 9, id: 'coordinator_tasks', title: 'Coordinator Agent creates and distributes tasks', agentId: 'coordinator', handoffTo: ['venue', 'budget', 'marketing'], phaseLabel: 'Phase 1 • 3 Weeks Out' },
  { stepIndex: 1, totalSteps: 9, id: 'venue_select', title: 'Venue Agent selects Balewadi Tech Hub — Hall B', agentId: 'venue', handoffTo: ['budget', 'marketing'], phaseLabel: 'Phase 1 • 3 Weeks Out' },
  { stepIndex: 2, totalSteps: 9, id: 'budget_validate', title: 'Budget Agent validates INR 200,000 expenses', agentId: 'budget', handoffTo: ['marketing'], phaseLabel: 'Phase 1 • 3 Weeks Out' },
  { stepIndex: 3, totalSteps: 9, id: 'marketing_flyer', title: 'Marketing Agent generates event flyer and invitations', agentId: 'marketing', handoffTo: ['registration'], phaseLabel: 'Phase 1 • 3 Weeks Out' },
  { stepIndex: 4, totalSteps: 9, id: 'registration_process', title: 'Registration Agent processes attendee registrations', agentId: 'registration', handoffTo: ['catering'], phaseLabel: 'Phase 1 • 3 Weeks Out' },
  { stepIndex: 5, totalSteps: 9, id: 'catering_calc', title: 'Catering Agent calculates food & dietary requirements', agentId: 'catering', handoffTo: ['quality'], phaseLabel: 'Phase 2 • 5 Days Before' },
  { stepIndex: 6, totalSteps: 9, id: 'unexpected_venue_change', title: 'Unexpected Venue Change (5 Days Before): Cascade to 5 Agents', agentId: 'venue', handoffTo: ['marketing', 'registration', 'catering', 'budget', 'quality'], phaseLabel: 'Disruption • 5 Days Before', isDisruption: true },
  { stepIndex: 7, totalSteps: 9, id: 'quality_verify', title: 'Quality Checker verifies all preparations & consistency', agentId: 'quality', handoffTo: ['followup'], phaseLabel: 'Phase 3 • Event Day Ready' },
  { stepIndex: 8, totalSteps: 9, id: 'followup_thanks', title: 'Follow-up Agent generates post-event thank-you messages', agentId: 'followup', handoffTo: [], phaseLabel: 'Phase 4 • Post-Event' },
];

export async function handleLocalFallback(path: string, options?: RequestInit): Promise<any> {
  const method = (options?.method || 'GET').toUpperCase();
  const body = options?.body ? JSON.parse(String(options.body)) : {};
  let s = getState();
  const now = new Date().toISOString();

  const addLog = (agentId: string, trigger: string, msg: string) => {
    const ag = s.agents.find((a: any) => a.id === agentId);
    if (ag) {
      ag.tasks_completed += 1;
      ag.last_run_at = now;
      ag.status = 'completed';
    }
    s.logs.unshift({
      id: s.logs.length + 1,
      agent_id: agentId,
      agent_name: ag?.name || agentId,
      phase: s.eventState.current_phase,
      trigger_event: trigger,
      input_payload: JSON.stringify({ phase: s.eventState.current_phase, version: s.eventState.version }),
      output_payload: JSON.stringify({ action: msg }),
      read_keys: ag?.read_permissions || ['event_state'],
      write_keys: ag?.write_permissions || ['board_tasks'],
      execution_mode: 'simulation',
      status: 'success',
      duration_ms: 115 + Math.floor(Math.random() * 80),
      created_at: now,
    });
    s.eventState.version += 1;
    s.handoffs += 1;
    s.stalePrevented += 1;
    s.versions.unshift({ id: s.versions.length + 1, version: s.eventState.version, author_agent: ag?.name || agentId, summary: msg, state_snapshot: '{}', created_at: now });
  };

  if (path === '/health') {
    return { ok: true, liveAI: false, mode: 'simulation', modeLabel: 'Deterministic Simulation Mode (Browser)' };
  }

  if (path === '/overview') {
    const spent = s.budgetItems.reduce((acc: number, b: any) => acc + b.spent, 0);
    const allocated = s.budgetItems.reduce((acc: number, b: any) => acc + b.allocated, 0);
    return {
      eventState: s.eventState,
      totalRegistrations: s.attendees.length,
      checkedInCount: s.attendees.filter((a: any) => a.checked_in).length,
      budgetAllocated: allocated,
      budgetSpent: spent,
      activeAgentsCount: s.agents.filter((a: any) => a.status !== 'paused').length,
      completedTasksCount: s.tasks.filter((t: any) => t.status === 'verified').length,
      totalTasksCount: s.tasks.length,
      agents: s.agents,
      tasks: s.tasks,
      recentLogs: s.logs.slice(0, 12),
      metrics: { total_handoffs: s.handoffs, stale_incidents_prevented: s.stalePrevented, errors_prevented: s.errorsPrevented },
    };
  }

  if (path === '/simulation/sequence') return { steps: SEQUENCE };

  if (path === '/simulation/sequence-step' && method === 'POST') {
    const idx = Number(body.stepIndex ?? 0);
    const step = SEQUENCE[idx];
    const logsEmitted: string[] = [];
    if (idx === 0) {
      s = createInitialState();
      const msg = 'Distributed Phase 1 tasks across Venue, Budget & Marketing agents.';
      addLog('coordinator', 'sim_seq:coordinator_tasks', msg);
      logsEmitted.push(msg);
    } else if (idx === 6) {
      s.eventState.venue_room = 'Balewadi Grand Auditorium — Hall A';
      s.eventState.venue_capacity = 250;
      s.schedule.forEach((sc: any) => { if (sc.room.includes('Hall B')) sc.room = s.eventState.venue_room; });
      s.marketingAssets.forEach((m: any) => { m.content = m.content.replace('Hall B', 'Hall A'); });
      const msgs = [
        ['venue', 'handoff:venue_room_change', 'Upgraded venue to Balewadi Grand Auditorium — Hall A (250 cap).'],
        ['marketing', 'handoff:venue_room_change', 'Updated summit flyers & invitations to Hall A.'],
        ['registration', 'handoff:venue_room_change_attendee_sync', 'Synced attendee check-in passes to Hall A.'],
        ['catering', 'handoff:venue_room_change_delivery_sync', 'Updated catering delivery bay to Hall A.'],
        ['budget', 'handoff:venue_room_change_recalculate', 'Recalculated INR 200,000 budget (within guardrail).'],
        ['quality', 'verify_phase', 'Verified consistency across all 5 dependent agents.'],
      ];
      for (const [ag, tr, m] of msgs) {
        addLog(ag, tr, m);
        logsEmitted.push(m);
      }
      s.errorsPrevented += 2;
    } else if (idx === 7) {
      s.eventState.current_phase = 3;
      s.eventState.phase_verified = true;
      s.tasks.forEach((t: any) => { t.status = 'verified'; t.approval_status = 'approved'; });
      s.attendees.slice(0, 48).forEach((a: any) => { a.checked_in = true; });
      const msg = 'Quality Checker verified all preparations. Event Day unlocked.';
      addLog('quality', 'verify_phase', msg);
      logsEmitted.push(msg);
    } else if (idx === 8) {
      s.eventState.current_phase = 4;
      s.marketingAssets.unshift({ id: `mkt-ty-${Date.now()}`, type: 'reminder', title: 'NEXUS 2027 Thank-You & Slides', channel: 'Email', content: 'Thank you for attending NEXUS 2027 in Pune!', status: 'awaiting_approval', updated_at: now });
      const msg = 'Generated post-event thank-you pack (awaiting human approval).';
      addLog('followup', 'sim_seq:post_event_thank_you', msg);
      logsEmitted.push(msg);
    } else {
      if (idx === 5) s.eventState.current_phase = 2;
      const msg = `${step.title} completed cleanly.`;
      addLog(step.agentId, `sim_seq:${step.id}`, msg);
      logsEmitted.push(msg);
    }
    saveState(s);
    return { ok: true, step, logsEmitted, completed: idx === SEQUENCE.length - 1 };
  }

  if (path === '/simulation/reset' && method === 'POST') {
    const fresh = createInitialState();
    saveState(fresh);
    return { ok: true };
  }

  if (path === '/simulation/verify' && method === 'POST') {
    s.eventState.phase_verified = true;
    addLog('quality', 'verify_phase', `Phase ${s.eventState.current_phase} verified by Quality Checker.`);
    saveState(s);
    return { verified: true, issues: [], summary: `Phase ${s.eventState.current_phase} VERIFIED by Quality Checker Agent.` };
  }

  if (path === '/simulation/advance' && method === 'POST') {
    s.eventState.current_phase = Math.min(4, s.eventState.current_phase + 1);
    saveState(s);
    return { advanced: true, current_phase: s.eventState.current_phase, message: `Advanced to Phase ${s.eventState.current_phase}` };
  }

  if (path === '/simulation/scenario' && method === 'POST') {
    addLog('coordinator', body.scenario, `Handled ${body.scenario} across Shared Event Board.`);
    s.errorsPrevented += 1;
    saveState(s);
    return { ok: true, message: `Scenario "${body.scenario}" processed by AI agent team.` };
  }

  if (path === '/agents') return { agents: s.agents, logs: s.logs };
  if (path === '/agents/logs') return { logs: [...s.logs].reverse() };
  if (path.startsWith('/agents/')) {
    const id = path.split('/')[2];
    if (path.endsWith('/run') || path.endsWith('/retry')) {
      addLog(id, 'manual_run', `Executed ${id} agent task.`);
    } else if (path.endsWith('/pause')) {
      const ag = s.agents.find((a: any) => a.id === id);
      if (ag) ag.status = 'paused';
    } else if (path.endsWith('/resume')) {
      const ag = s.agents.find((a: any) => a.id === id);
      if (ag) ag.status = 'idle';
    } else if (path.endsWith('/config')) {
      const ag = s.agents.find((a: any) => a.id === id);
      if (ag) {
        if (body.model) ag.model = body.model;
        if (body.system_instructions) ag.system_instructions = body.system_instructions;
      }
    }
    saveState(s);
    return { ok: true };
  }

  if (path === '/board') return { eventState: s.eventState, tasks: s.tasks, versions: s.versions };
  if (path === '/board/tasks' && method === 'POST') {
    s.tasks.unshift({ id: `task-${Date.now()}`, title: body.title, description: body.description || '', assigned_agent: body.assigned_agent || 'coordinator', status: 'awaiting_approval', priority: 'medium', phase: s.eventState.current_phase, depends_on: [], requires_approval: true, approval_status: 'pending', approval_reason: 'Organizer sign-off requested', updated_at: now });
    saveState(s);
    return { ok: true };
  }
  if (path.startsWith('/board/tasks/') && method === 'PATCH') {
    const id = path.split('/')[3];
    const t = s.tasks.find((x: any) => x.id === id);
    if (t) {
      if (body.approval_action === 'approve') { t.approval_status = 'approved'; t.status = 'verified'; }
      else if (body.approval_action === 'reject') { t.approval_status = 'rejected'; t.status = 'backlog'; }
      else if (body.status) t.status = body.status;
    }
    saveState(s);
    return { ok: true };
  }

  if (path === '/budget') return { totalBudget: s.eventState.total_budget, items: s.budgetItems };
  if (path === '/budget' && method === 'POST') {
    s.budgetItems.push({ id: `b-${Date.now()}`, category: body.category, description: body.description, allocated: Number(body.allocated), spent: Number(body.spent || 0), status: 'planned', owner_agent: 'budget', requires_approval: true, approved: false });
    saveState(s);
    return { ok: true };
  }
  if (path.startsWith('/budget/') && method === 'PATCH') {
    const id = path.split('/')[2];
    const b = s.budgetItems.find((x: any) => x.id === id);
    if (b && typeof body.approved === 'boolean') { b.approved = body.approved; b.status = 'approved'; }
    saveState(s);
    return { ok: true };
  }

  if (path === '/marketing') return { assets: s.marketingAssets, eventInfo: s.eventState };
  if (path === '/marketing/generate' && method === 'POST') {
    s.marketingAssets.unshift({ id: `mkt-${Date.now()}`, type: body.type, title: body.title, channel: body.channel, content: `${s.eventState.event_name} | ${s.eventState.venue_room}, Pune | ${s.eventState.event_date}`, status: 'awaiting_approval', updated_at: now });
    saveState(s);
    return { ok: true };
  }
  if (path.startsWith('/marketing/') && method === 'PATCH') {
    const id = path.split('/')[2];
    const m = s.marketingAssets.find((x: any) => x.id === id);
    if (m && body.status) m.status = body.status;
    saveState(s);
    return { ok: true };
  }

  if (path === '/attendees') return { attendees: s.attendees };
  if (path === '/attendees' && method === 'POST') {
    s.attendees.unshift({ id: `att-${Date.now()}`, name: body.name, email: body.email, role: body.role, organization: body.organization || 'Pune Tech', dietary: body.dietary || 'Standard', checked_in: false, registered_at: now, ticket_type: 'General' });
    saveState(s);
    return { ok: true };
  }
  if (path.includes('/checkin') && method === 'PATCH') {
    const id = path.split('/')[2];
    const a = s.attendees.find((x: any) => x.id === id);
    if (a) a.checked_in = Boolean(body.checked_in);
    saveState(s);
    return { ok: true };
  }

  if (path === '/event-night') {
    return { schedule: s.schedule, issues: s.issues, totalAttendees: s.attendees.length, checkedIn: s.attendees.filter((a: any) => a.checked_in).length, logs: s.logs.slice(0, 12), currentPhase: s.eventState.current_phase, venueRoom: s.eventState.venue_room };
  }
  if (path === '/event-night/issues' && method === 'POST') {
    s.issues.unshift({ id: `iss-${Date.now()}`, title: body.title, severity: body.severity, assigned_agent: body.assigned_agent, status: 'open', resolution: null, created_at: now });
    saveState(s);
    return { ok: true };
  }
  if (path.startsWith('/event-night/issues/') && method === 'PATCH') {
    const id = path.split('/')[3];
    const iss = s.issues.find((x: any) => x.id === id);
    if (iss) { iss.status = body.status; iss.resolution = body.resolution; }
    saveState(s);
    return { ok: true };
  }
  if (path.startsWith('/event-night/schedule/') && method === 'PATCH') {
    const id = path.split('/')[3];
    const sc = s.schedule.find((x: any) => x.id === id);
    if (sc) sc.status = body.status;
    saveState(s);
    return { ok: true };
  }

  if (path === '/analytics') {
    const spent = s.budgetItems.reduce((acc: number, b: any) => acc + b.spent, 0);
    const verified = s.tasks.filter((t: any) => t.status === 'verified').length;
    const completionRate = Math.round((verified / Math.max(1, s.tasks.length)) * 100);
    const budgetUtil = Math.round((spent / s.eventState.total_budget) * 100);
    return {
      coordinated: { infoAccuracy: 100, totalHandoffs: s.handoffs, errorsDetected: s.errorsPrevented, budgetUtilization: budgetUtil, taskCompletionRate: completionRate },
      baseline: { infoAccuracy: Math.max(24, 100 - s.handoffs * 4), totalHandoffs: 0, errorsDetected: 0, budgetUtilization: Math.min(160, budgetUtil + 22), taskCompletionRate: Math.max(28, Math.round(completionRate * 0.55)) },
      logsCount: s.logs.length,
      boardVersion: s.eventState.version,
    };
  }

  return { ok: true };
}
