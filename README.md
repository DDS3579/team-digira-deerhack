# Alaichi — Smart Cardamom Curing, Traceability & Batch Economics

**Alaichi** is a Nepal-focused smart curing, batch assurance, and commercial economics platform for **large black cardamom** (*Alaichi* / *Amomum subulatum*). Built for farmers, kiln operators, cooperatives, and exporters, it pairs kiln-side IoT telemetry with deterministic process checks, a printable Digital Batch Passport, and a batch-level commercial ledger.

---

## Core Capabilities

- **Kiln Telemetry & Monitoring (`/dashboard`, `/devices`)**
  - Ingests live readings from an **ESP32-S3** node with a **DS18B20** product-bed temperature probe and **DHT22** ambient air temperature/humidity sensor (via Wi-Fi HTTP or browser **Web Serial** bridge), plus a deterministic 24-hour **SIMULATION** mode.
  - Tracks exposure time across configured temperature bands (provisional demo profile: Low `<45°C`, Main `45–55°C`, Final `55–65°C`, Over `>65°C`), detects telemetry gaps (`>60s`), and surfaces stale/offline device health honestly.
- **Process Checks & Evidence (`/batches`, `/batches/[id]`, `/quality`)**
  - Deterministic **Process Copilot** checks for over-temperature excursions, stale telemetry, missing moisture anchors, and prolonged data gaps — requiring human acknowledgement (no automated kiln or fuel actuator control).
  - Records scale weights, handheld moisture-meter anchors (mass-balance estimation vs. unanchored range), physical inspections, and accredited lab results.
- **Digital Batch Passport (`/card/[id]`)**
  - Print-ready traceability summary linking process band exposure, data coverage, moisture evidence, inspections, lab reports, and lot lineage.
- **Business & Batch Economics (`/business`, `/business/batches`, `/business/pricing`, `/business/settings`)**
  - Supports both **`OWN_AND_SELL`** (procurement + curing + product sales) and **`DRYING_SERVICE`** (service-fee curing without counting customer crop value as operator cost/revenue).
  - Tracks direct expenses, issued invoices, customer receipts, supplier payments, gross contribution, margin, cost per dried kg, and a margin-based Pricing Calculator (default `NPR`).
- **Public Landing & Local Demo Auth (`/`, `/login`, `/signup`)**
  - Public landing page at `/` connected to client-side `localStorage` demo authentication (Web Crypto PBKDF2-SHA256) protecting operational routes.

---

## Repository Structure

```text
team-digira-deerhack/
├── frontend/               # Main Next.js 16 (App Router) application + API routes
│   ├── src/app/
│   │   ├── page.tsx        # Public landing page (/)
│   │   ├── login/          # Local demo sign-in
│   │   ├── signup/         # Local demo sign-up
│   │   ├── (app)/          # Authenticated workspace: /dashboard, /batches, /devices, /quality, /card, /business
│   │   └── api/            # Next.js route handlers (/api/batches, /api/readings, /api/business/*, etc.)
│   ├── src/lib/
│   │   ├── domain/         # Pure process physics, exposure, moisture, coverage
│   │   ├── copilot/        # Deterministic rule-based process checks
│   │   ├── passport/       # Digital Batch Passport builder
│   │   ├── business/       # Commercial calculations & JSON persistence
│   │   └── auth/           # Web Crypto PBKDF2 localStorage auth
│   └── data/               # Local JSON persistence (store.json & business/store.json)
├── landing/                # Standalone marketing app (optional port 3001)
├── firmware/               # ESP32-S3 MicroPython edge firmware
├── scripts/                # Hardware/simulation utilities
└── docs/                   # Architecture, domain, API, and test specifications
```

---

## Quick Start

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:3000`**:
1. Browse the landing page at `/`, then click **Get Started** (`/signup`) or **Sign in** (`/login`).
2. Create a local demo account to enter **`/dashboard`**.
3. Switch between **LIVE** and **SIMULATION** modes, log weights or moisture anchors via **Log data**, inspect **`/batches`**, **`/devices`**, **`/quality`**, **`/card/[id]`**, and manage batch P&L under **Business** (`/business`).

### Verification Commands

```bash
cd frontend
npx tsc --noEmit
npm run lint
```

---

## Important Disclaimers & Scope

- **Decision-support only:** Alaichi is an advisory monitoring prototype, not a certified kiln controller or automated fire/fuel actuator.
- **Evidence vs. Certification:** Sensor logs and mass-balance moisture estimates do not replace handheld moisture meters or accredited lab tests (volatile oil, aflatoxin, PAHs, pesticide residue), and a Batch Passport is a traceability record rather than an export certificate.
- **Demo Persistence:** Local JSON file storage (`frontend/data/`) and browser `localStorage` authentication are designed for single-instance hackathon/demo use; production deployment requires server-side authentication, a persistent database, and automated backups.
