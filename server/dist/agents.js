"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isLiveAIConfigured = isLiveAIConfigured;
exports.runSingleAgent = runSingleAgent;
exports.verifyCurrentPhase = verifyCurrentPhase;
exports.triggerScenario = triggerScenario;
exports.advanceSimulationPhase = advanceSimulationPhase;
const db_js_1 = require("./db.js");
function isLiveAIConfigured() {
    return Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);
}
async function callLiveModelIfConfigured(agent, prompt) {
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;
    if (geminiKey && agent.model.startsWith('gemini')) {
        try {
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${agent.model}:generateContent?key=${geminiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: `${agent.system_instructions}\n\nTask:\n${prompt}` }] }],
                }),
            });
            if (res.ok) {
                const data = (await res.json());
                const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (text)
                    return { text, mode: 'live_ai' };
            }
        }
        catch {
            // Fall back to deterministic simulation if network/API fails
        }
    }
    if (openaiKey && agent.model.startsWith('gpt')) {
        try {
            const res = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${openaiKey}`,
                },
                body: JSON.stringify({
                    model: agent.model,
                    messages: [
                        { role: 'system', content: agent.system_instructions },
                        { role: 'user', content: prompt },
                    ],
                    max_tokens: 300,
                }),
            });
            if (res.ok) {
                const data = (await res.json());
                const text = data?.choices?.[0]?.message?.content;
                if (text)
                    return { text, mode: 'live_ai' };
            }
        }
        catch {
            // Fall back to deterministic simulation
        }
    }
    return { text: '', mode: 'simulation' };
}
function getEventState() {
    const db = (0, db_js_1.getDb)();
    const row = db.prepare('SELECT * FROM event_state WHERE id = 1').get();
    return {
        ...row,
        phase_verified: Boolean(row.phase_verified),
        conflicts: JSON.parse(row.conflicts || '[]'),
    };
}
function bumpBoardVersion(authorAgent, summary) {
    const db = (0, db_js_1.getDb)();
    const state = getEventState();
    const nextVersion = state.version + 1;
    const now = new Date().toISOString();
    db.prepare('UPDATE event_state SET version = ?, updated_at = ? WHERE id = 1').run(nextVersion, now);
    db.prepare(`
    INSERT INTO board_versions (version, author_agent, summary, state_snapshot, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(nextVersion, authorAgent, summary, JSON.stringify({
        version: nextVersion,
        phase: state.current_phase,
        venue_room: state.venue_room,
        venue_capacity: state.venue_capacity,
        catering_headcount: state.catering_headcount,
        keynote_speaker: state.keynote_speaker,
        speaker_status: state.speaker_status,
        conflicts_count: state.conflicts.filter((c) => !c.resolved).length,
    }), now);
}
function incrementMetrics(handoffs = 1, stalePrevented = 0, errorsPrevented = 0) {
    const db = (0, db_js_1.getDb)();
    db.prepare(`
    UPDATE simulation_metrics
    SET total_handoffs = total_handoffs + ?,
        stale_incidents_prevented = stale_incidents_prevented + ?,
        errors_prevented = errors_prevented + ?
    WHERE id = 1
  `).run(handoffs, stalePrevented, errorsPrevented);
}
function logAgentExecution(params) {
    const db = (0, db_js_1.getDb)();
    const now = new Date().toISOString();
    db.prepare(`
    INSERT INTO agent_logs (
      agent_id, agent_name, phase, trigger_event, input_payload, output_payload,
      read_keys, write_keys, execution_mode, status, duration_ms, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(params.agentId, params.agentName, params.phase, params.triggerEvent, JSON.stringify(params.inputPayload), JSON.stringify(params.outputPayload), JSON.stringify(params.readKeys), JSON.stringify(params.writeKeys), params.executionMode, params.status, params.durationMs, now);
}
async function runSingleAgent(agentId, triggerEvent = 'manual_run') {
    const db = (0, db_js_1.getDb)();
    const row = db.prepare('SELECT * FROM agents WHERE id = ?').get(agentId);
    if (!row)
        throw new Error(`Agent ${agentId} not found`);
    if (row.status === 'paused') {
        throw new Error(`${row.name} is currently paused. Resume it before running.`);
    }
    const agent = {
        ...row,
        read_permissions: JSON.parse(row.read_permissions),
        write_permissions: JSON.parse(row.write_permissions),
        triggers: JSON.parse(row.triggers),
    };
    const state = getEventState();
    const now = new Date().toISOString();
    const start = Date.now();
    db.prepare("UPDATE agents SET status = 'running', error_message = NULL WHERE id = ?").run(agentId);
    const attendeeCount = db.prepare('SELECT COUNT(*) as c FROM attendees').get().c;
    const budgetTotals = db.prepare('SELECT SUM(allocated) as allocated, SUM(spent) as spent FROM budget_items').get();
    const prompt = `Event: ${state.event_name} (${state.location}, ${state.event_date}). Phase: ${state.current_phase}. Venue: ${state.venue_room} (cap ${state.venue_capacity}). Attendees: ${attendeeCount}. Budget spent: INR ${budgetTotals.spent}/${state.total_budget}. Trigger: ${triggerEvent}. Provide a concise 1-sentence operational action.`;
    const aiResult = await callLiveModelIfConfigured(agent, prompt);
    let outputSummary = aiResult.text;
    if (!outputSummary) {
        switch (agentId) {
            case 'coordinator':
                outputSummary = `Synchronized Phase ${state.current_phase} board state (v${state.version}). ${state.conflicts.filter((c) => !c.resolved).length} active conflicts monitored.`;
                break;
            case 'venue':
                outputSummary = `Verified ${state.venue_room} capacity (${state.venue_capacity} seats) against ${attendeeCount} registered attendees.`;
                break;
            case 'marketing':
                outputSummary = `Synced promotional copy & flyer metadata with current venue (${state.venue_room}) and keynote (${state.keynote_speaker}).`;
                break;
            case 'registration':
                outputSummary = `Audited ${attendeeCount} registrations across Developers, Founders, Investors, and Students.`;
                break;
            case 'catering':
                outputSummary = `Aligned catering headcount (${state.catering_headcount}) and dietary trays with latest attendee intake.`;
                break;
            case 'budget':
                outputSummary = `Audited INR ${budgetTotals.spent.toLocaleString('en-IN')} spent against INR ${state.total_budget.toLocaleString('en-IN')} budget cap.`;
                break;
            case 'followup':
                outputSummary = `Prepared speaker & attendee follow-up queue (Keynote: ${state.keynote_speaker}, status: ${state.speaker_status}).`;
                break;
            case 'quality':
                return await verifyCurrentPhase();
            default:
                outputSummary = `Executed ${triggerEvent} successfully.`;
        }
    }
    const durationMs = Math.max(95, Date.now() - start + Math.floor(Math.random() * 80));
    db.prepare(`
    UPDATE agents SET status = 'completed', last_run_at = ?, tasks_completed = tasks_completed + 1 WHERE id = ?
  `).run(now, agentId);
    logAgentExecution({
        agentId: agent.id,
        agentName: agent.name,
        phase: state.current_phase,
        triggerEvent,
        inputPayload: { phase: state.current_phase, board_version: state.version, attendees: attendeeCount, spent: budgetTotals.spent },
        outputPayload: { action: outputSummary },
        readKeys: agent.read_permissions,
        writeKeys: agent.write_permissions,
        executionMode: aiResult.mode,
        status: 'success',
        durationMs,
    });
    incrementMetrics(1, 1, 0);
    bumpBoardVersion(agent.name, outputSummary);
    return { agentId, outputSummary, mode: aiResult.mode };
}
async function verifyCurrentPhase() {
    const db = (0, db_js_1.getDb)();
    const state = getEventState();
    const now = new Date().toISOString();
    const attendeeCount = db.prepare('SELECT COUNT(*) as c FROM attendees').get().c;
    const budgetTotals = db.prepare('SELECT SUM(spent) as spent FROM budget_items').get();
    const pendingApprovals = db.prepare("SELECT COUNT(*) as c FROM board_tasks WHERE requires_approval = 1 AND approval_status = 'pending' AND phase <= ?").get(state.current_phase).c;
    const issues = [];
    const unresolvedConflicts = state.conflicts.filter((c) => !c.resolved);
    if (unresolvedConflicts.length > 0) {
        issues.push(`${unresolvedConflicts.length} unresolved conflict(s) on Shared Board`);
    }
    if (attendeeCount > state.venue_capacity) {
        issues.push(`Attendee count (${attendeeCount}) exceeds venue capacity (${state.venue_capacity})`);
    }
    if (budgetTotals.spent > state.total_budget) {
        issues.push(`Spent budget (INR ${budgetTotals.spent.toLocaleString('en-IN')}) exceeds INR ${state.total_budget.toLocaleString('en-IN')} limit`);
    }
    if (pendingApprovals > 0) {
        issues.push(`${pendingApprovals} human approval gate(s) pending in Phase ${state.current_phase}`);
    }
    const passed = issues.length === 0;
    db.prepare('UPDATE event_state SET phase_verified = ?, updated_at = ? WHERE id = 1').run(passed ? 1 : 0, now);
    db.prepare("UPDATE agents SET status = ?, last_run_at = ?, tasks_completed = tasks_completed + 1 WHERE id = 'quality'").run(passed ? 'completed' : 'waiting_approval', now);
    const summary = passed
        ? `Phase ${state.current_phase} VERIFIED by Quality Checker Agent. All constraints, capacity, budget, and approvals clear.`
        : `Phase ${state.current_phase} BLOCKED by Quality Checker Agent: ${issues.join('; ')}.`;
    logAgentExecution({
        agentId: 'quality',
        agentName: 'Quality Checker Agent',
        phase: state.current_phase,
        triggerEvent: 'verify_phase',
        inputPayload: { attendeeCount, venue_capacity: state.venue_capacity, spent: budgetTotals.spent, pendingApprovals, unresolvedConflicts: unresolvedConflicts.length },
        outputPayload: { verified: passed, issues, summary },
        readKeys: ['event_state', 'board_tasks', 'budget_items', 'attendees'],
        writeKeys: ['event_state.phase_verified'],
        executionMode: isLiveAIConfigured() ? 'live_ai' : 'simulation',
        status: passed ? 'success' : 'pending_approval',
        durationMs: 165,
    });
    if (!passed) {
        incrementMetrics(1, 0, 1);
    }
    else {
        incrementMetrics(1, 1, 1);
    }
    bumpBoardVersion('Quality Checker Agent', summary);
    return { verified: passed, issues, summary };
}
async function triggerScenario(scenario) {
    const db = (0, db_js_1.getDb)();
    const state = getEventState();
    const now = new Date().toISOString();
    const conflicts = [...state.conflicts];
    const metricsRow = db.prepare('SELECT scenarios_triggered FROM simulation_metrics WHERE id = 1').get();
    const triggeredList = JSON.parse(metricsRow?.scenarios_triggered || '[]');
    if (!triggeredList.includes(scenario))
        triggeredList.push(scenario);
    db.prepare('UPDATE simulation_metrics SET scenarios_triggered = ? WHERE id = 1').run(JSON.stringify(triggeredList));
    if (scenario === 'registration_surge') {
        // Add 72 attendees to push total past 180 capacity
        const insertAtt = db.prepare(`
      INSERT INTO attendees (id, name, email, role, organization, dietary, checked_in, registered_at, ticket_type)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
    `);
        const existingCount = db.prepare('SELECT COUNT(*) as c FROM attendees').get().c;
        const roles = ['Developer', 'Founder', 'Investor', 'Student'];
        const diets = ['Standard', 'Vegetarian', 'Vegan', 'Jain', 'Gluten-Free'];
        for (let i = 1; i <= 72; i++) {
            const idx = existingCount + i;
            insertAtt.run(`att-surge-${idx}`, `Surge Attendee ${idx}`, `attendee${idx}@puneai.in`, roles[i % 4], 'Pune Startup Network', diets[i % 5], now, i % 5 === 0 ? 'VIP' : 'General');
        }
        const newTotal = existingCount + 72;
        db.prepare('UPDATE event_state SET expected_attendees = ?, phase_verified = 0, updated_at = ? WHERE id = 1').run(newTotal, now);
        if (newTotal > state.venue_capacity) {
            conflicts.push({
                id: `conf-cap-${Date.now()}`,
                type: 'capacity',
                severity: 'critical',
                message: `Registration surge reached ${newTotal} attendees, exceeding ${state.venue_room} capacity (${state.venue_capacity}).`,
                detected_by: 'Registration Agent',
                resolved: false,
            });
            db.prepare('UPDATE event_state SET conflicts = ? WHERE id = 1').run(JSON.stringify(conflicts));
        }
        db.prepare(`
      INSERT INTO board_tasks (id, title, description, assigned_agent, status, priority, phase, depends_on, requires_approval, approval_status, approval_reason, updated_at)
      VALUES (?, ?, ?, ?, 'awaiting_approval', 'critical', ?, '[]', 1, 'pending', ?, ?)
    `).run(`task-surge-${Date.now()}`, 'Approve Hall Upgrade for Registration Surge', `Registrations hit ${newTotal}. Venue Agent recommends upgrading to Balewadi Grand Auditorium (250 seats).`, 'venue', state.current_phase, 'Room upgrade contract requires organizer approval', now);
        logAgentExecution({
            agentId: 'registration',
            agentName: 'Registration Agent',
            phase: state.current_phase,
            triggerEvent: 'registration_surge',
            inputPayload: { previous_count: existingCount, added: 72 },
            outputPayload: { new_total: newTotal, alert: 'Capacity exceeded! Handed off to Venue & Catering Agents.' },
            readKeys: ['attendees', 'event_state.venue_capacity'],
            writeKeys: ['attendees', 'event_state.expected_attendees', 'event_state.conflicts'],
            executionMode: 'simulation',
            status: 'success',
            durationMs: 140,
        });
        incrementMetrics(3, 2, 1);
        bumpBoardVersion('Registration Agent', `Registration surge: ${newTotal} attendees. Capacity conflict raised & handed off to Venue Agent.`);
        return { scenario, message: `Registration surged to ${newTotal} attendees! Venue upgrade approval task created.` };
    }
    if (scenario === 'venue_room_change') {
        const newRoom = 'Balewadi Grand Auditorium — Hall A';
        const newCap = 250;
        const updatedConflicts = conflicts.map((c) => (c.type === 'capacity' ? { ...c, resolved: true } : c));
        db.prepare('UPDATE event_state SET venue_room = ?, venue_capacity = ?, conflicts = ?, phase_verified = 0, updated_at = ? WHERE id = 1').run(newRoom, newCap, JSON.stringify(updatedConflicts), now);
        db.prepare("UPDATE schedule_items SET room = ? WHERE room LIKE '%Hall B%'").run(newRoom);
        db.prepare("UPDATE marketing_assets SET content = REPLACE(REPLACE(content, 'Balewadi Tech Hub — Hall B', ?), 'Balewadi Tech Hub, Pune', ?), status = 'awaiting_approval', updated_at = ?").run(newRoom, `${newRoom}, Pune`, now);
        db.prepare("UPDATE board_tasks SET status = 'verified', approval_status = 'approved' WHERE title LIKE '%Hall Upgrade%'").run();
        logAgentExecution({
            agentId: 'marketing',
            agentName: 'Marketing & Promotion Agent',
            phase: state.current_phase,
            triggerEvent: 'handoff:venue_room_change',
            inputPayload: { new_room: newRoom, new_capacity: newCap },
            outputPayload: { action: `Updated summit flyer & reminder drafts to ${newRoom} (awaiting approval).` },
            readKeys: ['event_state.venue_room', 'marketing_assets'],
            writeKeys: ['marketing_assets'],
            executionMode: 'simulation',
            status: 'success',
            durationMs: 130,
        });
        logAgentExecution({
            agentId: 'venue',
            agentName: 'Venue Management Agent',
            phase: state.current_phase,
            triggerEvent: 'venue_room_change',
            inputPayload: { old_room: state.venue_room, old_capacity: state.venue_capacity },
            outputPayload: { new_room: newRoom, new_capacity: newCap, handoff: 'Notified Marketing Agent & Schedule' },
            readKeys: ['event_state', 'schedule_items'],
            writeKeys: ['event_state.venue_room', 'event_state.venue_capacity', 'schedule_items'],
            executionMode: 'simulation',
            status: 'success',
            durationMs: 190,
        });
        incrementMetrics(3, 2, 1);
        bumpBoardVersion('Venue Management Agent', `Venue upgraded to ${newRoom} (${newCap} seats). Schedule & Marketing drafts synced.`);
        return { scenario, message: `Venue changed to ${newRoom} (250 capacity). Schedule and Marketing automatically synced.` };
    }
    if (scenario === 'catering_change') {
        const newHeadcount = Math.max(state.catering_headcount + 55, 215);
        const notes = 'Standard: 102, Vegetarian: 58, Vegan: 28, Jain: 19, Gluten-Free: 8';
        db.prepare('UPDATE event_state SET catering_headcount = ?, catering_dietary_notes = ?, phase_verified = 0, updated_at = ? WHERE id = 1').run(newHeadcount, notes, now);
        db.prepare('UPDATE budget_items SET spent = spent + 18500 WHERE id = ?').run('b-2');
        logAgentExecution({
            agentId: 'catering',
            agentName: 'Catering Agent',
            phase: state.current_phase,
            triggerEvent: 'catering_change',
            inputPayload: { old_headcount: state.catering_headcount },
            outputPayload: { new_headcount: newHeadcount, dietary_notes: notes, cost_delta: '+INR 18,500' },
            readKeys: ['attendees', 'event_state'],
            writeKeys: ['event_state.catering_headcount', 'event_state.catering_dietary_notes', 'budget_items'],
            executionMode: 'simulation',
            status: 'success',
            durationMs: 155,
        });
        incrementMetrics(2, 1, 1);
        bumpBoardVersion('Catering Agent', `Catering updated to ${newHeadcount} meals with expanded Vegan/Jain/GF trays (+INR 18,500).`);
        return { scenario, message: `Catering updated to ${newHeadcount} meals (+INR 18,500 dietary adjustment).` };
    }
    if (scenario === 'budget_exceeded') {
        db.prepare("UPDATE budget_items SET spent = 92000, status = 'overspent' WHERE id = 'b-1'").run();
        const totals = db.prepare('SELECT SUM(spent) as spent FROM budget_items').get();
        conflicts.push({
            id: `conf-budget-${Date.now()}`,
            type: 'budget',
            severity: 'critical',
            message: `Projected spend (INR ${totals.spent.toLocaleString('en-IN')}) exceeds INR 200,000 limit! Contingency reallocation required.`,
            detected_by: 'Budget Management Agent',
            resolved: false,
        });
        db.prepare('UPDATE event_state SET conflicts = ?, phase_verified = 0, updated_at = ? WHERE id = 1').run(JSON.stringify(conflicts), now);
        db.prepare(`
      INSERT INTO board_tasks (id, title, description, assigned_agent, status, priority, phase, depends_on, requires_approval, approval_status, approval_reason, updated_at)
      VALUES (?, ?, ?, ?, 'awaiting_approval', 'critical', ?, '[]', 1, 'pending', ?, ?)
    `).run(`task-budget-${Date.now()}`, 'Approve Budget Reallocation & Sponsorship Offset', `Total spend reached INR ${totals.spent.toLocaleString('en-IN')}. Budget Agent proposes trimming print collateral & activating INR 25,000 micro-sponsorship.`, 'budget', state.current_phase, 'Budget override / reallocation requires Rameshwar Chate approval', now);
        logAgentExecution({
            agentId: 'budget',
            agentName: 'Budget Management Agent',
            phase: state.current_phase,
            triggerEvent: 'budget_exceeded',
            inputPayload: { total_budget: state.total_budget, projected_spent: totals.spent },
            outputPayload: { status: 'OVERSPENT', proposal: 'Trim print spend by INR 8,000 & apply Contingency Reserve' },
            readKeys: ['budget_items', 'event_state'],
            writeKeys: ['event_state.conflicts', 'board_tasks'],
            executionMode: 'simulation',
            status: 'pending_approval',
            durationMs: 135,
        });
        incrementMetrics(2, 1, 1);
        bumpBoardVersion('Budget Management Agent', `Budget alert: INR ${totals.spent.toLocaleString('en-IN')} exceeds INR 200,000 cap.`);
        return { scenario, message: `Budget exceeded alert triggered (INR ${totals.spent.toLocaleString('en-IN')}). Approval task created.` };
    }
    // speaker_cancellation
    const replacement = 'Meera Nair (VP of AI, Sarvam Tech)';
    db.prepare("UPDATE event_state SET keynote_speaker = ?, speaker_status = 'replaced', phase_verified = 0, updated_at = ? WHERE id = 1").run(replacement, now);
    db.prepare("UPDATE schedule_items SET speaker = ? WHERE id = 'sch-2'").run(replacement);
    db.prepare(`
    INSERT INTO marketing_assets (id, type, title, channel, content, status, updated_at)
    VALUES (?, 'social', 'Keynote Speaker Update Announcement', 'LinkedIn & X', ?, 'awaiting_approval', ?)
  `).run(`mkt-spk-${Date.now()}`, `Speaker Update for NEXUS 2027 Pune: We are thrilled to welcome ${replacement} as our Opening Keynote Speaker on March 20, 2027!`, now);
    logAgentExecution({
        agentId: 'followup',
        agentName: 'Follow-up Agent',
        phase: state.current_phase,
        triggerEvent: 'speaker_cancellation',
        inputPayload: { cancelled_speaker: state.keynote_speaker },
        outputPayload: { replacement_speaker: replacement, handoff: 'Schedule updated & Marketing drafted announcement (awaiting approval)' },
        readKeys: ['event_state', 'schedule_items'],
        writeKeys: ['event_state.keynote_speaker', 'schedule_items', 'marketing_assets'],
        executionMode: 'simulation',
        status: 'success',
        durationMs: 220,
    });
    incrementMetrics(3, 2, 1);
    bumpBoardVersion('Follow-up Agent', `Keynote speaker replaced with ${replacement}. Schedule & Marketing updated.`);
    return { scenario, message: `Keynote cancellation handled! Replaced with ${replacement} and drafted announcement.` };
}
async function advanceSimulationPhase() {
    const db = (0, db_js_1.getDb)();
    const state = getEventState();
    if (!state.phase_verified) {
        const check = await verifyCurrentPhase();
        if (!check.verified) {
            return {
                advanced: false,
                current_phase: state.current_phase,
                blocked_reason: check.summary,
                issues: check.issues,
            };
        }
    }
    if (state.current_phase >= 4) {
        return {
            advanced: true,
            current_phase: 4,
            message: 'All 4 event phases completed! Event completion report is ready.',
        };
    }
    const nextPhase = (state.current_phase + 1);
    const now = new Date().toISOString();
    db.prepare('UPDATE event_state SET current_phase = ?, phase_verified = 0, updated_at = ? WHERE id = 1').run(nextPhase, now);
    if (nextPhase === 2) {
        await runSingleAgent('coordinator', 'phase_2_init');
        await runSingleAgent('marketing', 'phase_2_reminders');
        await runSingleAgent('catering', 'phase_2_dietary_lock');
    }
    else if (nextPhase === 3) {
        // Event day: simulate live check-ins & schedule live status
        db.prepare("UPDATE attendees SET checked_in = 1 WHERE rowid <= 118").run();
        db.prepare("UPDATE schedule_items SET status = 'completed' WHERE id IN ('sch-1', 'sch-2')").run();
        db.prepare("UPDATE schedule_items SET status = 'live' WHERE id = 'sch-3'").run();
        await runSingleAgent('registration', 'phase_3_event_day_checkin');
        await runSingleAgent('venue', 'phase_3_av_check');
    }
    else if (nextPhase === 4) {
        db.prepare("UPDATE schedule_items SET status = 'completed'").run();
        db.prepare(`
      INSERT INTO marketing_assets (id, type, title, channel, content, status, updated_at)
      VALUES (?, 'reminder', 'Post-Event Thank You & Slides Pack', 'Email', ?, 'awaiting_approval', ?)
    `).run(`mkt-thanks-${Date.now()}`, `Thank you for joining NEXUS — AI Startup & Innovation Summit 2027 in Pune! Access speaker slides, demo links, and our 2-minute feedback form inside.\n\nBest,\nRameshwar Chate`, now);
        await runSingleAgent('followup', 'phase_4_post_event_thanks');
        await runSingleAgent('budget', 'phase_4_final_reconciliation');
    }
    bumpBoardVersion('Coordinator Agent', `Advanced simulation to Phase ${nextPhase}.`);
    return { advanced: true, current_phase: nextPhase, message: `Advanced to Phase ${nextPhase}` };
}
