# RISA GrowthOS — Festival Growth Command Center

A production-quality **Festival Growth Command Center** built for the **RISA Growth APM Assignment (Challenge A — Attendee Growth)**.

RISA GrowthOS is the central operating system for a growth team scaling **RISA CampusFest 2025 (Bengaluru Edition)** — designed to measure the full attendee acquisition funnel, diagnose campaign bottlenecks, prioritize growth bets, manage execution tasks, forecast attendance, and act on insights via an embedded **AI Growth Analyst**.

---

## 1. Strategic Choice & City Rationale

- **Selected Challenge:** **Challenge A — Attendee Growth** (Maximize verified gate check-ins / actual attendees, strictly separating registrations from actual attendance).
- **Selected Tier-1 City:** **Bengaluru, India**
  - **College Density:** Highest concentration of Tier-1 engineering, research, design, and management campuses in India (IISc, IIIT-B, RVCE, BMSCE, PES University, MSRIT, Christ University, IIM-B) within a 30–45 minute commute.
  - **Transit & Digital Infrastructure:** Namma Metro connectivity enables weekend feeder shuttles; near-100% WhatsApp and UPI adoption supports 1-click QR registration and instant referral loops.
  - **Festival Culture:** Strong weekend hackathon, tech, and cultural festival demand across 150,000+ reachable students.

---

## 2. Growth Strategy & Prioritization Framework (ICCE)

Five distinct growth initiatives are ranked using a live, recalculatable **ICCE Prioritization Framework**:

$$\text{ICCE Score} = 0.35(\text{Impact}) + 0.25(\text{Confidence}) + 0.20(\text{Cost Efficiency}) + 0.20(\text{Ease / Low Effort})$$

1. **Rank #1 — Campus Ambassador Network (ICCE: 8.45):** 60+ ambassadors across 28 Bengaluru colleges with verified-attendance tiered payouts.
2. **Rank #2 — College Partnerships & Community Activation (ICCE: 7.95):** Official MoUs with IEEE, ACM, GDG, and cultural clubs for group contingents (85.6% show-up rate).
3. **Rank #3 — Squad Referral Engine (ICCE: 8.20):** "Squad-of-4 Fast-Track Gate Pass" viral loop (lowest CPA at ₹69).
4. **Rank #4 — High-Intent Paid Acquisition (ICCE: 6.15):** Meta/Instagram retargeting & Google Search capped by CPA thresholds (pausing broad Reels at ₹395 CPA).
5. **Rank #5 — Creator & Social Distribution (ICCE: 5.55):** Micro-creators transitioned from flat-fee deals (₹337 CPA) to hybrid affiliate models.

---

## 3. Dataset Structure & Provenance (Actual vs. Simulated)

RISA GrowthOS strictly distinguishes data provenance via UI badges (`Dataset`, `Simulated`, `Manual`, `Imported`):

- **Provided Historical Dataset (`Datasets/Attendee Dataset.xlsx`):**
  - **7 Core Campaigns (`C01–C07`):** Campus Ambassadors, Paid Social, Creator Partners, College Partnerships, Student Referrals, Organic Search, and Community Groups.
  - **Exact Aggregated Totals:** 2,840 registrations, 2,540 confirmed, and 2,090 unique admitted check-ins (including 145 unattributed/walk-in check-ins) across 86 daily marketing records (`src/data/campusfestDaily.json`).
- **Enriched Simulated Bengaluru Layer (`C08–C12` + Segments + Experiments + Tasks):**
  - Added realistic edge cases for AI diagnosis: budget overspending (`C08` Paid Instagram Reels at 111% budget, 4.7% Visit→Reg), low-reach/high-conversion (`C09` Hostel Sprint at ₹50 CPA), paused OOH (`C10`), insufficient sample size (`C11` LinkedIn Promo with 1,450 reach), and planned T-72h reminders (`C12`).
- **Data Mode Switcher:** In **Data & Settings**, you can toggle between **Full Enriched Dataset** and **Original CampusFest 2025 Dataset Only**, or reset demo data at any time.

---

## 4. Funnel Calculations & KPI Definitions

All calculations live in a single central analytics module (`src/lib/analytics.ts`) with zero-denominator guards:

- **CTR:** $\text{Clicks} / \text{Impressions} \times 100$
- **Visit-to-Registration %:** $\text{Registrations} / \text{Landing Page Visits} \times 100$
- **Registration-to-Attendance %:** $\text{Actual Attendees} / \text{Registrations} \times 100$
- **Cost per Registration (CPR):** $\text{Spend} / \text{Registrations}$ (INR)
- **Cost per Attendee (CPA):** $\text{Spend} / \text{Actual Attendees}$ (INR)
- **Attendance Forecast:** Blends 60% recent 14-day registration velocity + 40% cumulative velocity, multiplied by remaining campaign days and active-campaign momentum, converted at observed Reg→Attend rate (Base) or +8pp optimization (Stretch), capped at Venue Capacity (3,800).

---

## 5. Embedded AI Growth Analyst Architecture

The AI Growth Analyst (`src/lib/aiAnalyst.ts`) receives the **live application state** at query time (never a static snapshot):
- **Default Mode — Local Analytics Engine:** Zero-dependency deterministic analytics engine that computes answers directly from live campaigns, daily time-series, segments, tasks, and targets. Clearly badged `Local Analytics Engine (Live Data)`.
- **Optional LLM Mode:** Supports an optional Gemini API key in **Data & Settings** (stored in browser `localStorage`, never hardcoded in source) with automatic fallback to the Local Analytics Engine.
- **Structured Output:** Every analytical response returns **Answer**, **Evidence**, **Diagnosis**, **Recommendation**, **Expected Impact**, **Confidence**, and **Data Classification**.
- **Action Proposals with Confirmation:** Budget reallocations, campaign pauses, and task creations are proposed as interactive cards with **Apply Recommendation**, **View Calculation**, and **Dismiss**. Nothing mutates state without explicit user confirmation.
- **Uncertainty & Boundary Handling:** Refuses to fabricate metrics when asked about out-of-schema data (e.g., sponsor revenue, weather, NPS) or campaigns with `<2,000` reach.

---

## 6. Tech Stack & Project Structure

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts
- **Persistence:** `localStorage` (`risa_growthos_state_v1`) with CSV Export/Import and Reset controls

```text
src/
  components/ui.tsx          # Reusable badges, modals, toast notifications
  context/GrowthContext.tsx  # Persistent state, CRUD, AI action execution, activity log
  data/
    campusfestDaily.json     # 86-day time series extracted from Attendee Dataset.xlsx
    seedData.ts              # Provided dataset campaigns + enriched simulated layer
  layouts/AppShell.tsx       # Collapsible dark sidebar + top bar + notifications
  lib/
    analytics.ts             # Central KPI, funnel, forecast, ICCE & recommendation engine
    aiAnalyst.ts             # Grounded AI Growth Analyst + optional Gemini integration
  pages/
    OverviewPage.tsx         # Executive dashboard, funnel, charts, forecast, recommendations
    CampaignsPage.tsx        # Campaign CRUD + Campaign Detail view
    AudiencePage.tsx         # Segment analytics & calculated insights
    ExperimentsPage.tsx      # Experiments CRUD + 5 Ranked Growth Strategies (ICCE)
    TasksPage.tsx            # List, Kanban, Deadline views + workload tracking
    AIAnalystPage.tsx        # Embedded AI Growth Analyst with action confirmation
    DataSettingsPage.tsx     # Targets, inline data editor, CSV export/import, activity log
```

---

## 7. Setup, Run & Testing Instructions

### Prerequisites
- Node.js 18+ and npm

### Installation & Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### Production Build & Type Check
```bash
npm run build
```

### Deployment (Vercel)
Push to GitHub and import into Vercel with default Vite settings (`npm run build`, output directory `dist`).

---

## 8. Known Limitations

1. **Client-Side Persistence:** Data persists in `localStorage` rather than a multi-user cloud database (Supabase/Postgres). Clearing browser storage resets state (or use Export CSV to back up).
2. **Client-Side Optional API Key:** If a user enters a Gemini API key in Data & Settings, it is stored in browser `localStorage`; for multi-user production deployment, proxy LLM calls through a serverless `/api/ai` endpoint.
3. **Daily Time-Series Granularity:** The daily time-series reflects the 86-day CampusFest 2025 historical dataset; newly created manual campaigns update aggregate KPIs and forecasts immediately without backfilling historical daily bars.

---

## 9. AI Tools Used

- Built with **Antigravity** (AI coding & product engineering assistant) for dataset extraction, TypeScript architecture, analytics engine, and UI implementation, verified via `tsc -b`, `vite build`, and live browser testing.
