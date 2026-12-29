# NEXUS — System Architecture & Agent Orchestration

## 1. High-Level Architecture

NEXUS uses a decoupled client-server architecture with a centralized SQLite Shared Event Board:

- **Frontend (`src/`):** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, React Flow (`@xyflow/react`).
- **Backend (`server/src/`):** Node.js 18+, Express.js, TypeScript, `better-sqlite3`.
- **Persistence (`server/data/nexus.db`):** SQLite in WAL mode storing `event_state`, `agents`, `agent_logs`, `board_tasks`, `board_versions`, `budget_items`, `attendees`, `marketing_assets`, `schedule_items`, `event_issues`, and `simulation_metrics`.

## 2. Multi-Agent Workflow Diagram

```mermaid
flowchart TD
    CO["Coordinator Agent (Orchestrator)"] -->|Phase 1 Tasks| VN["Venue Management Agent"]
    CO -->|Budget Guardrail| BG["Budget Management Agent"]
    CO -->|Launch Promo| MK["Marketing & Promotion Agent"]
    MK -->|Registration Surge| RG["Registration Agent"]
    RG -->|Capacity Check| VN
    RG -->|Dietary Sync| CT["Catering Agent"]
    VN -->|5-Day Venue Change| MK
    VN -->|Venue Sync| RG
    VN -->|Delivery Update| CT
    VN -->|Recalculate| BG
    CT -->|Cost Delta| BG
    BG -->|Audit| QC["Quality Checker Agent"]
    MK -->|Drafts| QC
    RG -->|Headcount| QC
    QC -->|Phase Verified| FU["Follow-up Agent (Thank-You)"]
```

## 3. Shared Event Board & Guardrails
- **Version Control:** Every state mutation increments `event_state.version` and writes an immutable snapshot to `board_versions`.
- **Read/Write Permissions:** Each agent declares explicit `read_permissions` and `write_permissions` domains.
- **Human Approval Gates:** External emails, room upgrades, and budget reallocations pause at `awaiting_approval` until explicitly approved by the organizer.
- **Quality Checker Gate:** Blocks phase advancement (`phase_verified = 0`) whenever unresolved conflicts, capacity overruns, budget overruns, or pending approvals exist.

## 4. API Endpoints
- `GET /api/health` — Returns active execution mode (`Deterministic Simulation Mode` vs `Live AI Mode`).
- `GET /api/overview` — Returns `eventState`, KPIs, agents, tasks, and recent logs.
- `GET /api/simulation/sequence` & `POST /api/simulation/sequence-step` — Executes the 9-stage interactive workflow.
- `POST /api/simulation/verify`, `POST /api/simulation/advance`, `POST /api/simulation/scenario`, `POST /api/simulation/reset`
- `GET /api/analytics` — Computes Coordinated vs. Uncoordinated metrics directly from `agent_logs`, `board_tasks`, `budget_items`, and `event_state`.
- `GET /api/export/json`, `GET /api/export/csv`, `GET /api/export/report`
