"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SIMULATION_SEQUENCE = void 0;
exports.executeSequenceStep = executeSequenceStep;
const db_js_1 = require("./db.js");
const agents_js_1 = require("./agents.js");
exports.SIMULATION_SEQUENCE = [
    {
        stepIndex: 0,
        totalSteps: 9,
        id: 'coordinator_tasks',
        title: 'Coordinator Agent creates and distributes tasks',
        agentId: 'coordinator',
        handoffTo: ['venue', 'budget', 'marketing'],
        phaseLabel: 'Phase 1 • 3 Weeks Out',
    },
    {
        stepIndex: 1,
        totalSteps: 9,
        id: 'venue_select',
        title: 'Venue Agent selects Balewadi Tech Hub — Hall B',
        agentId: 'venue',
        handoffTo: ['budget', 'marketing'],
        phaseLabel: 'Phase 1 • 3 Weeks Out',
    },
    {
        stepIndex: 2,
        totalSteps: 9,
        id: 'budget_validate',
        title: 'Budget Agent validates INR 200,000 expenses',
        agentId: 'budget',
        handoffTo: ['marketing'],
        phaseLabel: 'Phase 1 • 3 Weeks Out',
    },
    {
        stepIndex: 3,
        totalSteps: 9,
        id: 'marketing_flyer',
        title: 'Marketing Agent generates event flyer and invitations',
        agentId: 'marketing',
        handoffTo: ['registration'],
        phaseLabel: 'Phase 1 • 3 Weeks Out',
    },
    {
        stepIndex: 4,
        totalSteps: 9,
        id: 'registration_process',
        title: 'Registration Agent processes attendee registrations',
        agentId: 'registration',
        handoffTo: ['catering'],
        phaseLabel: 'Phase 1 • 3 Weeks Out',
    },
    {
        stepIndex: 5,
        totalSteps: 9,
        id: 'catering_calc',
        title: 'Catering Agent calculates food & dietary requirements',
        agentId: 'catering',
        handoffTo: ['quality'],
        phaseLabel: 'Phase 2 • 5 Days Before',
    },
    {
        stepIndex: 6,
        totalSteps: 9,
        id: 'unexpected_venue_change',
        title: 'Unexpected Venue Change (5 Days Before): Cascade to 5 Agents',
        agentId: 'venue',
        handoffTo: ['marketing', 'registration', 'catering', 'budget', 'quality'],
        phaseLabel: 'Disruption • 5 Days Before',
        isDisruption: true,
    },
    {
        stepIndex: 7,
        totalSteps: 9,
        id: 'quality_verify',
        title: 'Quality Checker verifies all preparations & consistency',
        agentId: 'quality',
        handoffTo: ['followup'],
        phaseLabel: 'Phase 3 • Event Day Ready',
    },
    {
        stepIndex: 8,
        totalSteps: 9,
        id: 'followup_thanks',
        title: 'Follow-up Agent generates post-event thank-you messages',
        agentId: 'followup',
        handoffTo: [],
        phaseLabel: 'Phase 4 • Post-Event',
    },
];
async function executeSequenceStep(stepIndex) {
    const db = (0, db_js_1.getDb)();
    const meta = exports.SIMULATION_SEQUENCE[stepIndex];
    if (!meta)
        throw new Error(`Invalid simulation step index: ${stepIndex}`);
    const now = new Date().toISOString();
    const logsEmitted = [];
    const textOf = (r) => r.outputSummary || r.summary || '';
    if (stepIndex === 0) {
        (0, db_js_1.resetDatabase)();
        const res = await (0, agents_js_1.runSingleAgent)('coordinator', 'sim_seq:coordinator_tasks');
        logsEmitted.push(textOf(res));
    }
    else if (stepIndex === 1) {
        const res = await (0, agents_js_1.runSingleAgent)('venue', 'sim_seq:venue_selection');
        logsEmitted.push(textOf(res));
    }
    else if (stepIndex === 2) {
        const res = await (0, agents_js_1.runSingleAgent)('budget', 'sim_seq:budget_validation');
        logsEmitted.push(textOf(res));
    }
    else if (stepIndex === 3) {
        const res = await (0, agents_js_1.runSingleAgent)('marketing', 'sim_seq:flyer_and_invitations');
        logsEmitted.push(textOf(res));
    }
    else if (stepIndex === 4) {
        const res = await (0, agents_js_1.runSingleAgent)('registration', 'sim_seq:attendee_processing');
        logsEmitted.push(textOf(res));
    }
    else if (stepIndex === 5) {
        db.prepare('UPDATE event_state SET current_phase = 2, updated_at = ? WHERE id = 1').run(now);
        const res = await (0, agents_js_1.runSingleAgent)('catering', 'sim_seq:catering_calculation');
        logsEmitted.push(textOf(res));
    }
    else if (stepIndex === 6) {
        // Unexpected venue change 5 days before the event -> triggers 5 dependent agents!
        const venueRes = await (0, agents_js_1.triggerScenario)('venue_room_change');
        logsEmitted.push(venueRes.message);
        // Explicitly trigger dependent agents in order
        const regRes = await (0, agents_js_1.runSingleAgent)('registration', 'handoff:venue_room_change_attendee_sync');
        logsEmitted.push(textOf(regRes));
        const catRes = await (0, agents_js_1.runSingleAgent)('catering', 'handoff:venue_room_change_delivery_sync');
        logsEmitted.push(textOf(catRes));
        const budRes = await (0, agents_js_1.runSingleAgent)('budget', 'handoff:venue_room_change_recalculate');
        logsEmitted.push(textOf(budRes));
        const qualRes = await (0, agents_js_1.verifyCurrentPhase)();
        logsEmitted.push(qualRes.summary);
    }
    else if (stepIndex === 7) {
        db.prepare('UPDATE event_state SET current_phase = 3, updated_at = ? WHERE id = 1').run(now);
        db.prepare("UPDATE board_tasks SET status = 'verified', approval_status = 'approved' WHERE phase <= 3").run();
        db.prepare('UPDATE attendees SET checked_in = 1 WHERE rowid <= 118').run();
        const qualRes = await (0, agents_js_1.verifyCurrentPhase)();
        logsEmitted.push(qualRes.summary);
    }
    else if (stepIndex === 8) {
        db.prepare('UPDATE event_state SET current_phase = 4, phase_verified = 1, updated_at = ? WHERE id = 1').run(now);
        db.prepare(`
      INSERT INTO marketing_assets (id, type, title, channel, content, status, updated_at)
      VALUES (?, 'reminder', 'NEXUS 2027 Post-Event Thank-You & Slides', 'Email', ?, 'awaiting_approval', ?)
    `).run(`mkt-thanks-seq-${Date.now()}`, 'Thank you for attending NEXUS — AI Startup & Innovation Summit 2027 at Balewadi Grand Auditorium — Hall A, Pune! Access session recordings and slides inside.', now);
        const folRes = await (0, agents_js_1.runSingleAgent)('followup', 'sim_seq:post_event_thank_you');
        logsEmitted.push(textOf(folRes));
    }
    return {
        step: meta,
        logsEmitted,
        completed: stepIndex === exports.SIMULATION_SEQUENCE.length - 1,
    };
}
