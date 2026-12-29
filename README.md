# NEXUS — AI Startup & Innovation Summit 2027

**Handshake AI Skills Studio Mission:** *"Agent Handoffs: Run Your Own Event With an AI Team, From the First Flyer to the Thank-You."*

- **Event:** AI Startup & Innovation Summit 2027
- **Location:** Pune, India
- **Date:** March 20, 2027
- **Expected Attendees:** 200 (Developers, Founders, Investors, Students)
- **Budget:** INR 200,000
- **Organizer:** Rameshwar Chate

> **Short Description (474 chars):**
> NEXUS is a full-stack multi-agent AI event management platform built for the AI Startup & Innovation Summit 2027 in Pune. Eight autonomous agents coordinate via a version-controlled Shared Event Board, enforcing human approval gates and Quality Checker phase verification. When an unexpected venue change occurs five days out, dependent agents automatically cascade updates across marketing, registrations, catering, and budget—with live neural visualization, event replay, and log-based analytics.

---

## AI Agent Workflow Diagram

```mermaid
flowchart TD
    CO["Coordinator Agent"] -->|1. Distribute Tasks| VN["Venue Management Agent"]
    CO -->|2. Budget Guardrail| BG["Budget Management Agent"]
    CO -->|3. Launch Promo| MK["Marketing & Promotion Agent"]
    MK -->|4. Intake| RG["Registration Agent"]
    RG -->|5. Headcount| CT["Catering Agent"]
    VN -->|6. 5-Day Venue Change| MK
    VN -->|Venue Sync| RG
    VN -->|Delivery Sync| CT
    VN -->|Recalculate| BG
    BG -->|Audit| QC["Quality Checker Agent"]
    CT -->|Audit| QC
    QC -->|7. Phase Verified| FU["Follow-up Agent (Thank-You)"]
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full system architecture and [docs/SUBMISSION_KIT.md](docs/SUBMISSION_KIT.md) for the 60-second demo script.

---

## Simulation vs. Live AI Mode
- **Deterministic Simulation Mode (Default):** Works out-of-the-box with zero API keys required. Clearly labeled `SIMULATED AGENTS` / `Deterministic Simulation Mode` in the UI and execution terminal.
- **Live AI Mode (Optional):** Set `GEMINI_API_KEY` or `OPENAI_API_KEY` in `.env` (server-side only; never exposed to the frontend).

---

## Local Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment (optional):**
   ```bash
   cp .env.example .env
   ```
   Leave API keys blank to run in Deterministic Simulation Mode.

3. **Run development servers (Frontend + Backend):**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3001`

4. **Production Build & Start:**
   ```bash
   npm run build
   npm run build:server
   npm start
   ```

---

## Deployment Requirements

### Frontend (`dist/`)
- **Build Command:** `npm run build` (`tsc -b && vite build`)
- **Output:** Static bundle in `dist/` (can be served by the Express backend in single-origin mode or hosted on Vercel/Cloudflare/Netlify with `/api` proxied to the backend).
- **Security:** Never prefix backend AI keys with `VITE_`.

### Backend (`server/dist/`)
- **Runtime:** Node.js 18+ (supports `better-sqlite3` native bindings).
- **Build Command:** `npm run build:server` (`tsc -p server/tsconfig.json`)
- **Start Command:** `npm start` (`node server/dist/index.js`)
- **Storage:** Requires a **persistent filesystem/volume** for SQLite (`DATABASE_PATH=./server/data/nexus.db`). Do not deploy the Express + SQLite backend to ephemeral/stateless serverless functions without externalizing the database.
- **Environment Variables:** `PORT`, `NODE_ENV=production`, `DATABASE_PATH`, and optional `GEMINI_API_KEY` / `OPENAI_API_KEY`.
