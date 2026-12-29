"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDb = getDb;
exports.resetDatabase = resetDatabase;
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const DB_PATH = process.env.DATABASE_PATH || path_1.default.join(process.cwd(), 'server', 'data', 'nexus.db');
let db;
function getDb() {
    if (!db) {
        const dir = path_1.default.dirname(DB_PATH);
        if (!fs_1.default.existsSync(dir)) {
            fs_1.default.mkdirSync(dir, { recursive: true });
        }
        db = new better_sqlite3_1.default(DB_PATH);
        db.pragma('journal_mode = WAL');
        initSchema();
        seedIfEmpty();
    }
    return db;
}
function initSchema() {
    db.exec(`
    CREATE TABLE IF NOT EXISTS event_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      version INTEGER NOT NULL DEFAULT 1,
      event_name TEXT NOT NULL,
      location TEXT NOT NULL,
      venue_room TEXT NOT NULL,
      venue_capacity INTEGER NOT NULL,
      event_date TEXT NOT NULL,
      organizer TEXT NOT NULL,
      expected_attendees INTEGER NOT NULL,
      total_budget INTEGER NOT NULL,
      current_phase INTEGER NOT NULL DEFAULT 1,
      phase_verified INTEGER NOT NULL DEFAULT 0,
      keynote_speaker TEXT NOT NULL,
      speaker_status TEXT NOT NULL DEFAULT 'confirmed',
      catering_headcount INTEGER NOT NULL,
      catering_dietary_notes TEXT NOT NULL,
      conflicts TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      description TEXT NOT NULL,
      system_instructions TEXT NOT NULL,
      model TEXT NOT NULL,
      read_permissions TEXT NOT NULL,
      write_permissions TEXT NOT NULL,
      triggers TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'idle',
      last_run_at TEXT,
      tasks_completed INTEGER NOT NULL DEFAULT 0,
      error_message TEXT,
      color TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agent_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_id TEXT NOT NULL,
      agent_name TEXT NOT NULL,
      phase INTEGER NOT NULL,
      trigger_event TEXT NOT NULL,
      input_payload TEXT NOT NULL,
      output_payload TEXT NOT NULL,
      read_keys TEXT NOT NULL,
      write_keys TEXT NOT NULL,
      execution_mode TEXT NOT NULL DEFAULT 'simulation',
      status TEXT NOT NULL DEFAULT 'success',
      duration_ms INTEGER NOT NULL DEFAULT 120,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS board_tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      assigned_agent TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'backlog',
      priority TEXT NOT NULL DEFAULT 'medium',
      phase INTEGER NOT NULL DEFAULT 1,
      depends_on TEXT NOT NULL DEFAULT '[]',
      requires_approval INTEGER NOT NULL DEFAULT 0,
      approval_status TEXT NOT NULL DEFAULT 'none',
      approval_reason TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS board_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version INTEGER NOT NULL,
      author_agent TEXT NOT NULL,
      summary TEXT NOT NULL,
      state_snapshot TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS budget_items (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      allocated INTEGER NOT NULL,
      spent INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'planned',
      owner_agent TEXT NOT NULL,
      requires_approval INTEGER NOT NULL DEFAULT 0,
      approved INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS attendees (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      role TEXT NOT NULL,
      organization TEXT NOT NULL,
      dietary TEXT NOT NULL,
      checked_in INTEGER NOT NULL DEFAULT 0,
      registered_at TEXT NOT NULL,
      ticket_type TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS marketing_assets (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      channel TEXT NOT NULL,
      content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS schedule_items (
      id TEXT PRIMARY KEY,
      time TEXT NOT NULL,
      title TEXT NOT NULL,
      speaker TEXT NOT NULL,
      room TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'upcoming'
    );

    CREATE TABLE IF NOT EXISTS event_issues (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      severity TEXT NOT NULL,
      assigned_agent TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      resolution TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS simulation_metrics (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      total_handoffs INTEGER NOT NULL DEFAULT 4,
      stale_incidents_prevented INTEGER NOT NULL DEFAULT 2,
      errors_prevented INTEGER NOT NULL DEFAULT 1,
      scenarios_triggered TEXT NOT NULL DEFAULT '[]'
    );
  `);
}
function seedIfEmpty() {
    const existing = db.prepare('SELECT id FROM event_state WHERE id = 1').get();
    if (existing)
        return;
    seedDatabase();
}
function resetDatabase() {
    db.exec(`
    DELETE FROM event_state;
    DELETE FROM agents;
    DELETE FROM agent_logs;
    DELETE FROM board_tasks;
    DELETE FROM board_versions;
    DELETE FROM budget_items;
    DELETE FROM attendees;
    DELETE FROM marketing_assets;
    DELETE FROM schedule_items;
    DELETE FROM event_issues;
    DELETE FROM simulation_metrics;
  `);
    seedDatabase();
}
function seedDatabase() {
    const now = new Date().toISOString();
    db.prepare(`
    INSERT INTO event_state (
      id, version, event_name, location, venue_room, venue_capacity,
      event_date, organizer, expected_attendees, total_budget,
      current_phase, phase_verified, keynote_speaker, speaker_status,
      catering_headcount, catering_dietary_notes, conflicts, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(1, 1, 'AI Startup & Innovation Summit 2027', 'Pune, India', 'Balewadi Tech Hub — Hall B', 180, '2027-03-20', 'Rameshwar Chate', 200, 200000, 1, 0, 'Dr. Aarav Kulkarni (Founder, BharatLLM)', 'confirmed', 160, 'Standard: 85, Vegetarian: 45, Vegan: 15, Jain: 10, Gluten-Free: 5', JSON.stringify([]), now);
    const agents = [
        {
            id: 'coordinator',
            name: 'Coordinator Agent',
            role: 'Orchestration & Delegation',
            description: 'Master orchestrator that monitors the Shared Event Board, delegates tasks across agents, and resolves cross-domain conflicts.',
            system_instructions: 'Coordinate all 7 specialist agents for NEXUS 2027 in Pune. Maintain dependency order, trigger handoffs when state changes, and escalate human approval gates to Rameshwar Chate.',
            model: 'gemini-2.5-flash',
            read_permissions: ['event_state', 'board_tasks', 'agents', 'budget_items', 'attendees'],
            write_permissions: ['event_state.current_phase', 'board_tasks', 'event_issues'],
            triggers: ['phase_start', 'conflict_detected', 'speaker_cancellation', 'manual_run'],
            status: 'idle',
            tasks_completed: 2,
            color: '#8B5CF6',
        },
        {
            id: 'venue',
            name: 'Venue Management Agent',
            role: 'Logistics & Capacity',
            description: 'Manages venue room assignments, seating capacity, AV setup, and emergency room upgrades in Pune.',
            system_instructions: 'Ensure venue capacity >= registered attendees + 10% buffer. Any venue booking or room upgrade requires explicit human approval.',
            model: 'gemini-2.5-flash',
            read_permissions: ['event_state', 'attendees', 'schedule_items'],
            write_permissions: ['event_state.venue_room', 'event_state.venue_capacity', 'schedule_items', 'budget_items'],
            triggers: ['registration_surge', 'venue_room_change', 'phase_1_init'],
            status: 'idle',
            tasks_completed: 1,
            color: '#06B6D4',
        },
        {
            id: 'marketing',
            name: 'Marketing & Promotion Agent',
            role: 'Flyers, Social & Comms',
            description: 'Generates event flyers, LinkedIn/X copy, speaker announcements, and attendee reminder drafts.',
            system_instructions: 'Craft high-converting copy for Pune developers, founders, investors, and students. Never publish or send emails without human approval.',
            model: 'gpt-4o',
            read_permissions: ['event_state', 'attendees', 'schedule_items'],
            write_permissions: ['marketing_assets'],
            triggers: ['venue_room_change', 'speaker_cancellation', 'phase_2_init', 'phase_4_init'],
            status: 'idle',
            tasks_completed: 2,
            color: '#EC4899',
        },
        {
            id: 'registration',
            name: 'Registration Agent',
            role: 'Attendee Pipeline & Check-in',
            description: 'Tracks ticket registrations, dietary preferences, role distribution, and event-day QR check-ins.',
            system_instructions: 'Monitor registration velocity toward 200 attendees. Emit registration_surge trigger if count exceeds venue capacity or catering buffer.',
            model: 'gemini-2.5-flash',
            read_permissions: ['event_state', 'attendees'],
            write_permissions: ['attendees', 'event_state.expected_attendees'],
            triggers: ['registration_surge', 'phase_3_init'],
            status: 'idle',
            tasks_completed: 2,
            color: '#10B981',
        },
        {
            id: 'catering',
            name: 'Catering Agent',
            role: 'Menu & Dietary Sync',
            description: 'Synchronizes meal headcounts and dietary splits (Vegan, Jain, Gluten-Free, Veg) with live registration data.',
            system_instructions: 'Keep catering headcount aligned with confirmed attendees. Flag budget impact when specialty meal counts rise.',
            model: 'claude-3-5-sonnet',
            read_permissions: ['event_state', 'attendees', 'budget_items'],
            write_permissions: ['event_state.catering_headcount', 'event_state.catering_dietary_notes', 'budget_items'],
            triggers: ['registration_surge', 'catering_change', 'phase_2_init'],
            status: 'idle',
            tasks_completed: 1,
            color: '#F59E0B',
        },
        {
            id: 'budget',
            name: 'Budget Management Agent',
            role: 'INR 200,000 Guardrail',
            description: 'Tracks allocated vs spent INR across categories, detects overspending, and proposes reallocations.',
            system_instructions: 'Enforce INR 200,000 total budget cap. Raise critical conflict if projected spend exceeds limit; require human approval for any purchase.',
            model: 'gpt-4o',
            read_permissions: ['event_state', 'budget_items'],
            write_permissions: ['budget_items', 'event_state.conflicts'],
            triggers: ['budget_exceeded', 'venue_room_change', 'catering_change'],
            status: 'idle',
            tasks_completed: 1,
            color: '#3B82F6',
        },
        {
            id: 'followup',
            name: 'Follow-up Agent',
            role: 'Speaker & Post-Event Ops',
            description: 'Coordinates speaker confirmations, emergency replacements, thank-you notes, and post-event feedback surveys.',
            system_instructions: 'Draft personalized speaker briefs and post-event thank-you communications. Hold all outgoing emails at human approval gate.',
            model: 'claude-3-5-sonnet',
            read_permissions: ['event_state', 'attendees', 'schedule_items'],
            write_permissions: ['marketing_assets', 'event_state.keynote_speaker', 'event_state.speaker_status'],
            triggers: ['speaker_cancellation', 'phase_4_init'],
            status: 'idle',
            tasks_completed: 1,
            color: '#6366F1',
        },
        {
            id: 'quality',
            name: 'Quality Checker Agent',
            role: 'Phase Gate & Verification',
            description: 'Audits shared board consistency, verifies no unresolved conflicts or unapproved spends exist, and unlocks the next phase.',
            system_instructions: 'Block phase advancement if unresolved conflicts exist, venue capacity < attendees, or required human approvals are pending.',
            model: 'gemini-2.5-flash',
            read_permissions: ['event_state', 'board_tasks', 'budget_items', 'attendees', 'marketing_assets'],
            write_permissions: ['event_state.phase_verified', 'board_tasks'],
            triggers: ['verify_phase', 'conflict_resolved'],
            status: 'idle',
            tasks_completed: 1,
            color: '#14B8A6',
        },
    ];
    const insertAgent = db.prepare(`
    INSERT INTO agents (
      id, name, role, description, system_instructions, model,
      read_permissions, write_permissions, triggers, status,
      last_run_at, tasks_completed, error_message, color
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
    for (const a of agents) {
        insertAgent.run(a.id, a.name, a.role, a.description, a.system_instructions, a.model, JSON.stringify(a.read_permissions), JSON.stringify(a.write_permissions), JSON.stringify(a.triggers), a.status, now, a.tasks_completed, null, a.color);
    }
    const tasks = [
        {
            id: 'task-1',
            title: 'Lock Balewadi Tech Hub Hall B Hold',
            description: 'Confirm initial venue hold for 180 seats and AV package in Pune.',
            assigned_agent: 'venue',
            status: 'verified',
            priority: 'high',
            phase: 1,
            depends_on: [],
            requires_approval: 1,
            approval_status: 'approved',
            approval_reason: 'Venue contract hold requires organizer sign-off',
        },
        {
            id: 'task-2',
            title: 'Publish Summit Launch Flyer & Social Copy',
            description: 'Generate launch flyer and LinkedIn/X announcement for Pune tech community.',
            assigned_agent: 'marketing',
            status: 'verified',
            priority: 'high',
            phase: 1,
            depends_on: ['task-1'],
            requires_approval: 0,
            approval_status: 'none',
            approval_reason: null,
        },
        {
            id: 'task-3',
            title: 'Open Attendee Registration & Dietary Intake',
            description: 'Track early-bird registrations across Developers, Founders, Investors, and Students.',
            assigned_agent: 'registration',
            status: 'in_progress',
            priority: 'high',
            phase: 1,
            depends_on: ['task-2'],
            requires_approval: 0,
            approval_status: 'none',
            approval_reason: null,
        },
        {
            id: 'task-4',
            title: 'Approve Initial INR 200,000 Budget Allocation',
            description: 'Distribute budget across Venue, Catering, AV, Marketing, and Contingency.',
            assigned_agent: 'budget',
            status: 'verified',
            priority: 'critical',
            phase: 1,
            depends_on: ['task-1'],
            requires_approval: 1,
            approval_status: 'approved',
            approval_reason: 'Budget baseline approval by Rameshwar Chate',
        },
        {
            id: 'task-5',
            title: 'Draft VIP & Investor Invitation Emails',
            description: 'Prepare personalized invites for Pune angel investors and startup founders.',
            assigned_agent: 'marketing',
            status: 'awaiting_approval',
            priority: 'medium',
            phase: 2,
            depends_on: ['task-3'],
            requires_approval: 1,
            approval_status: 'pending',
            approval_reason: 'External email dispatch requires explicit human approval',
        },
        {
            id: 'task-6',
            title: 'Finalize Catering Menu & Dietary Split',
            description: 'Sync meal counts and Vegan/Jain/Gluten-Free trays with catering vendor.',
            assigned_agent: 'catering',
            status: 'backlog',
            priority: 'high',
            phase: 2,
            depends_on: ['task-3', 'task-4'],
            requires_approval: 1,
            approval_status: 'pending',
            approval_reason: 'Vendor purchase order requires organizer approval',
        },
    ];
    const insertTask = db.prepare(`
    INSERT INTO board_tasks (
      id, title, description, assigned_agent, status, priority, phase,
      depends_on, requires_approval, approval_status, approval_reason, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
    for (const t of tasks) {
        insertTask.run(t.id, t.title, t.description, t.assigned_agent, t.status, t.priority, t.phase, JSON.stringify(t.depends_on), t.requires_approval, t.approval_status, t.approval_reason, now);
    }
    const budgetItems = [
        { id: 'b-1', category: 'Venue & Hall Rental', description: 'Balewadi Tech Hub — Hall B (Full Day)', allocated: 65000, spent: 65000, status: 'approved', owner_agent: 'venue', requires_approval: 1, approved: 1 },
        { id: 'b-2', category: 'Catering & Refreshments', description: 'Lunch, High Tea & Specialty Dietary Meals', allocated: 55000, spent: 48000, status: 'planned', owner_agent: 'catering', requires_approval: 1, approved: 1 },
        { id: 'b-3', category: 'AV, Stage & Streaming', description: '4K LED Wall, Mics & Recording Rig', allocated: 32000, spent: 30000, status: 'approved', owner_agent: 'venue', requires_approval: 0, approved: 1 },
        { id: 'b-4', category: 'Marketing & Print', description: 'Digital Ads, Standees & Lanyards', allocated: 18000, spent: 14500, status: 'approved', owner_agent: 'marketing', requires_approval: 0, approved: 1 },
        { id: 'b-5', category: 'Speaker Travel & Hospitality', description: 'Keynote & Panelist Accommodation', allocated: 15000, spent: 12000, status: 'planned', owner_agent: 'followup', requires_approval: 0, approved: 1 },
        { id: 'b-6', category: 'Contingency Reserve', description: 'Emergency Buffer for Summit Day', allocated: 15000, spent: 0, status: 'planned', owner_agent: 'budget', requires_approval: 1, approved: 1 },
    ];
    const insertBudget = db.prepare(`
    INSERT INTO budget_items (id, category, description, allocated, spent, status, owner_agent, requires_approval, approved)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
    for (const b of budgetItems) {
        insertBudget.run(b.id, b.category, b.description, b.allocated, b.spent, b.status, b.owner_agent, b.requires_approval, b.approved);
    }
    // Seed 140 realistic attendees
    const firstNames = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan', 'Ananya', 'Diya', 'Saanvi', 'Aadhya', 'Kiara', 'Myra', 'Pari', 'Riya', 'Navya', 'Meera', 'Rohan', 'Siddharth', 'Karan', 'Neha', 'Pooja', 'Tanvi', 'Vikram', 'Nikhil', 'Pranav', 'Sneha'];
    const lastNames = ['Deshmukh', 'Kulkarni', 'Joshi', 'Patil', 'Sharma', 'Verma', 'Nair', 'Iyer', 'Gupta', 'Mehta', 'Chavan', 'Bhosale', 'Gokhale', 'Pawar', 'Kale', 'Rao', 'Menon', 'Kapoor', 'Malhotra', 'Banerjee'];
    const orgs = ['PuneAI Labs', 'Sarvam Tech', 'Persistent Systems', 'COEP Tech', 'Bajaj Finserv AI', 'Zensar', 'KPIT', 'IIT Bombay Alumni', 'Peak XV Scout', 'Blume Fellows', 'IndieForge', 'NeuralCraft', 'Deccan Ventures', 'Symbiosis Tech'];
    const roles = ['Developer', 'Founder', 'Investor', 'Student'];
    const dietaries = ['Standard', 'Vegetarian', 'Vegan', 'Jain', 'Gluten-Free'];
    const insertAttendee = db.prepare(`
    INSERT INTO attendees (id, name, email, role, organization, dietary, checked_in, registered_at, ticket_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
    for (let i = 1; i <= 140; i++) {
        const fn = firstNames[(i * 7) % firstNames.length];
        const ln = lastNames[(i * 11) % lastNames.length];
        const name = `${fn} ${ln}`;
        const email = `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@example.in`;
        const role = roles[i % 10 < 4 ? 0 : i % 10 < 7 ? 1 : i % 10 < 9 ? 3 : 2];
        const org = orgs[(i * 3) % orgs.length];
        const dietary = i % 15 === 0 ? 'Jain' : i % 11 === 0 ? 'Vegan' : i % 23 === 0 ? 'Gluten-Free' : i % 3 === 0 ? 'Vegetarian' : 'Standard';
        const ticket = role === 'Investor' ? 'VIP' : role === 'Student' ? 'Student' : 'General';
        const regDate = new Date(Date.UTC(2027, 1, 25 + (i % 14), 10, i % 60)).toISOString();
        insertAttendee.run(`att-${i}`, name, email, role, org, dietary, 0, regDate, ticket);
    }
    const marketingAssets = [
        {
            id: 'mkt-1',
            type: 'flyer',
            title: 'NEXUS 2027 Official Summit Flyer',
            channel: 'Print & Digital Poster',
            content: 'NEXUS — AI Startup & Innovation Summit 2027 | March 20, 2027 | Balewadi Tech Hub, Pune | 200+ Builders, Founders, Investors & Students | Organized by Rameshwar Chate.',
            status: 'approved',
        },
        {
            id: 'mkt-2',
            type: 'social',
            title: 'LinkedIn Launch Announcement',
            channel: 'LinkedIn',
            content: 'Pune’s sharpest AI builders, founders, and investors are converging on March 20, 2027 for NEXUS — AI Startup & Innovation Summit! Expect live agentic demos, founder panels, and 200 curated seats. Register now.',
            status: 'approved',
        },
        {
            id: 'mkt-3',
            type: 'invitation',
            title: 'VIP Investor & Founder Invitation',
            channel: 'Email',
            content: 'Dear Partner,\n\nYou are cordially invited as a VIP Guest to NEXUS — AI Startup & Innovation Summit 2027 in Pune on March 20, 2027. Join 200 top AI developers, founders, and investors for a full day of keynotes and startup showcases.\n\nWarm regards,\nRameshwar Chate',
            status: 'awaiting_approval',
        },
        {
            id: 'mkt-4',
            type: 'reminder',
            title: '48-Hour Attendee Check-in Reminder',
            channel: 'Email & WhatsApp',
            content: 'Hi there! NEXUS 2027 kicks off in 48 hours at Balewadi Tech Hub, Pune. Doors open at 08:30 AM IST. Keep your QR pass ready for instant check-in!',
            status: 'draft',
        },
    ];
    const insertMkt = db.prepare(`
    INSERT INTO marketing_assets (id, type, title, channel, content, status, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
    for (const m of marketingAssets) {
        insertMkt.run(m.id, m.type, m.title, m.channel, m.content, m.status, now);
    }
    const schedule = [
        { id: 'sch-1', time: '08:30 AM', title: 'Registration, QR Check-in & Breakfast', speaker: 'Registration & Catering Teams', room: 'Main Atrium', status: 'upcoming' },
        { id: 'sch-2', time: '09:30 AM', title: 'Opening Keynote: Sovereign & Agentic AI in India', speaker: 'Dr. Aarav Kulkarni (Founder, BharatLLM)', room: 'Balewadi Tech Hub — Hall B', status: 'upcoming' },
        { id: 'sch-3', time: '11:00 AM', title: 'Founder Panel: From Prototype to INR 10Cr ARR', speaker: 'Riya Deshmukh, Vikram Mehta & Panel', room: 'Balewadi Tech Hub — Hall B', status: 'upcoming' },
        { id: 'sch-4', time: '01:00 PM', title: 'Networking Lunch & Investor Office Hours', speaker: 'Curated Founder-Investor Tables', room: 'Dining Pavilion', status: 'upcoming' },
        { id: 'sch-5', time: '02:30 PM', title: 'Live Agent Handoffs Workshop', speaker: 'Rameshwar Chate & Engineering Lead', room: 'Balewadi Tech Hub — Hall B', status: 'upcoming' },
        { id: 'sch-6', time: '04:30 PM', title: 'AI Startup Pitch Finale & Closing Remarks', speaker: 'Top 5 Pune AI Startups', room: 'Balewadi Tech Hub — Hall B', status: 'upcoming' },
    ];
    const insertSch = db.prepare(`
    INSERT INTO schedule_items (id, time, title, speaker, room, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
    for (const s of schedule) {
        insertSch.run(s.id, s.time, s.title, s.speaker, s.room, s.status);
    }
    // Initial logs for Event Replay
    const initialLogs = [
        {
            agent_id: 'coordinator',
            agent_name: 'Coordinator Agent',
            phase: 1,
            trigger_event: 'phase_1_init',
            input_payload: JSON.stringify({ event: 'AI Startup & Innovation Summit 2027', budget: 200000, expected_attendees: 200 }),
            output_payload: JSON.stringify({ action: 'Initialized Phase 1 (3 weeks out) and delegated venue, budget, and marketing tasks.' }),
            read_keys: JSON.stringify(['event_state']),
            write_keys: JSON.stringify(['board_tasks']),
            duration_ms: 145,
        },
        {
            agent_id: 'venue',
            agent_name: 'Venue Management Agent',
            phase: 1,
            trigger_event: 'task_delegated:task-1',
            input_payload: JSON.stringify({ location: 'Pune, India', initial_capacity: 180 }),
            output_payload: JSON.stringify({ venue_room: 'Balewadi Tech Hub — Hall B', capacity: 180, status: 'Hold confirmed after human approval' }),
            read_keys: JSON.stringify(['event_state']),
            write_keys: JSON.stringify(['event_state.venue_room', 'budget_items']),
            duration_ms: 210,
        },
        {
            agent_id: 'marketing',
            agent_name: 'Marketing & Promotion Agent',
            phase: 1,
            trigger_event: 'venue_confirmed',
            input_payload: JSON.stringify({ venue: 'Balewadi Tech Hub — Hall B', date: '2027-03-20' }),
            output_payload: JSON.stringify({ flyer: 'Generated NEXUS 2027 Flyer', social: 'Published LinkedIn launch copy' }),
            read_keys: JSON.stringify(['event_state']),
            write_keys: JSON.stringify(['marketing_assets']),
            duration_ms: 180,
        },
        {
            agent_id: 'registration',
            agent_name: 'Registration Agent',
            phase: 1,
            trigger_event: 'marketing_launched',
            input_payload: JSON.stringify({ target: 200 }),
            output_payload: JSON.stringify({ registered: 140, breakdown: { Developer: 56, Founder: 42, Student: 28, Investor: 14 } }),
            read_keys: JSON.stringify(['attendees']),
            write_keys: JSON.stringify(['attendees']),
            duration_ms: 160,
        },
    ];
    const insertLog = db.prepare(`
    INSERT INTO agent_logs (
      agent_id, agent_name, phase, trigger_event, input_payload, output_payload,
      read_keys, write_keys, execution_mode, status, duration_ms, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'simulation', 'success', ?, ?)
  `);
    for (const l of initialLogs) {
        insertLog.run(l.agent_id, l.agent_name, l.phase, l.trigger_event, l.input_payload, l.output_payload, l.read_keys, l.write_keys, l.duration_ms, now);
    }
    db.prepare(`
    INSERT INTO board_versions (version, author_agent, summary, state_snapshot, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(1, 'Coordinator Agent', 'Initial Phase 1 baseline: Balewadi Tech Hub Hall B (180 cap), INR 200,000 budget, 140 initial registrations.', JSON.stringify({ venue_room: 'Balewadi Tech Hub — Hall B', venue_capacity: 180, total_budget: 200000, phase: 1 }), now);
    db.prepare(`
    INSERT INTO simulation_metrics (id, total_handoffs, stale_incidents_prevented, errors_prevented, scenarios_triggered)
    VALUES (1, 4, 2, 1, '[]')
  `).run();
}
