# ALAICHI — Project Context & Agent Handoff

> **Purpose:** This file is the single source of truth for every human developer and AI coding agent working on Alaichi. Read it before changing code. Follow the ownership boundaries and API contract exactly. If a requirement is unclear, raise it with Person 1 (Project Lead) rather than inventing a new interface.

---

## 1. Project overview

**Alaichi** is a kiln-side temperature-monitoring and batch decision-support prototype for cardamom drying.

The system is designed to help an operator see temperature conditions during a drying batch, receive local alerts when temperatures leave the proposed bands, record batch weights, estimate moisture transparently, and generate a printable batch report.

### Core product capabilities

1. Read kiln-side temperature from a **DS18B20** probe.
2. Read relative humidity and secondary temperature from a **DHT22** placed at a suitable cooler sampling point.
3. Evaluate temperature bands on the ESP32 so the buzzer and LEDs continue working if Wi-Fi or the laptop is disconnected.
4. Send valid sensor readings from an **ESP32-S3 running MicroPython** to a local Next.js API over Wi-Fi and HTTP.
5. Display the current readings, temperature history, status, alerts, batch weights, and estimated moisture in a Next.js dashboard.
6. Generate a clearly labelled simulated batch for demonstrations and testing.
7. Generate a printable batch card that records the batch conditions and clearly states its limitations.

### What Alaichi is not

- It is **not** a certified kiln controller or a quality-certification device.
- It does not directly measure moisture inside the cardamom pods. Weight is measured; moisture is estimated unless a handheld moisture-meter anchor reading is entered.
- It does not measure aflatoxin, PAHs, or other chemical contaminants.
- It does not automatically control fire, airflow, an exhaust damper, or a motor in this MVP.
- It does not use VPD, Lewis drying-time estimation, heat-dose modelling, or an ML/agentic system in the MVP.
- It has not yet been field-validated in a production kiln. The initial demonstration is a bench prototype.

Do not make public-facing copy or UI claims that imply otherwise.

---

## 2. Locked technical stack

| Area | Technology | Purpose |
|---|---|---|
| Hardware | ESP32-S3 | Sensor reading and local alerts |
| Firmware | MicroPython | Sensor drivers, validation, alert logic, networking |
| Temperature | DS18B20 | Primary temperature reading |
| Humidity / secondary temperature | DHT22 | Relative humidity and secondary temperature reading |
| Local alerts | Buzzer + green / amber / red LEDs | Offline status indication |
| Device communication | Wi-Fi + HTTP POST | Send readings to the laptop |
| Web framework | Next.js App Router + TypeScript | Application and API |
| Styling | Tailwind CSS | Layout and design system |
| UI components | shadcn/ui | Forms, cards, dialogs, tables, buttons |
| Visual effects | Magic UI | Restrained landing-page effects and transitions |
| Charts | Recharts (and compatible Tremor components where useful) | Temperature timeline and analytics |
| Validation | Zod | Validate data received by the server |
| MVP storage | Local JSON files | Persist batches, readings, weights, and anchors |
| Shared logic | TypeScript | Temperature bands and moisture calculations |

### Architecture decisions

- Use **one repository** for the Next.js app and ESP32 firmware.
- Use **HTTP POST every 10 seconds** from the ESP32. MQTT is out of scope for the MVP.
- Use **dashboard polling every 2 seconds** (or a similarly modest interval) for updates. WebSockets are out of scope for the MVP.
- Run the Next.js app on the development laptop and connect the ESP32 over the same local network.
- Keep local alerts on the ESP32. Do not depend on the web app to activate the buzzer or LEDs.
- Use JSON file storage for the hackathon prototype. Keep the storage layer isolated so it can be replaced with a database later.
- Use a simulator with an explicit `SIMULATION` source label. Never mix simulated readings into a batch labelled `LIVE`.
- No mains wiring, relays, automatic fire control, motor control, or servo control in this MVP.

---

## 3. System architecture and data flow

```text
DS18B20 ───────────────┐
                      ├──> ESP32-S3 / MicroPython
DHT22 ─────────────────┘       │
                               ├── Validate sensor values
Buzzer + 3 LEDs <───────────────┤
                               ├── Evaluate temperature bands locally
                               └── JSON over Wi-Fi / HTTP POST
                                          │
                                          ▼
                              Next.js Route Handler
                                          │
                                  Zod validation
                                          │
                                  Server timestamp
                                          │
                                  JSON storage layer
                                          │
                           ┌──────────────┴──────────────┐
                           ▼                             ▼
                   Physics / metrics               Batch API response
                           │                             │
                           └──────────────┬──────────────┘
                                          ▼
                                 Next.js dashboard
                                          │
                             Charts / alerts / batch card
```

### Responsibilities by layer

**Firmware:** read sensors, reject invalid readings, evaluate local temperature status, operate buzzer/LEDs, and transmit JSON. It must continue local monitoring when the network is unavailable.

**Backend:** authenticate the device request, validate the payload, add the authoritative server timestamp and source, store readings, manage batches/weights/anchors, and serve batch data.

**Physics module:** calculate temperature-band durations, data gaps, weight remaining, and anchored or assumed moisture estimates. It must not silently treat estimates as measurements.

**Dashboard:** display API data, show the source/status clearly, let an operator enter weights and a moisture-meter anchor, and expose a printable batch card.

**Landing page:** explain the problem, product, workflow, intended users, prototype status, and limitations. It must not contain dashboard or API logic.

---

## 4. Four-person work division and strict file ownership

Each person owns the folders listed below. Work in parallel. Do not edit another person's owned files without first coordinating with that person and Person 1.

### Person 1 — Project Lead + Physics + Dashboard

**Owns:**

```text
src/app/layout.tsx
src/app/globals.css
src/app/(app)/**
src/components/dashboard/**
src/components/shared/**
src/lib/contracts.ts
src/lib/physics.ts
src/lib/simulator.ts
src/lib/client/**
```

**Responsibilities:**

- Maintain this project context and coordinate integration.
- Own the shared TypeScript data contract in `src/lib/contracts.ts`.
- Implement temperature-band classification and band-duration calculations.
- Implement data-gap handling and alert-event derivation for the dashboard.
- Implement measured weight-remaining calculations.
- Implement moisture estimation from a handheld meter anchor and the clearly labelled assumed range when no anchor exists.
- Implement deterministic 24-hour simulation data using the same reading contract as live readings.
- Build the dashboard, batch list/detail views, dashboard cards, temperature chart, alerts, forms, and print view.
- Own the global application shell, design tokens, shared UI components, and shared navigation.
- Review integration and ensure that UI labels distinguish LIVE, SIMULATION, measured, estimated, and demo-entered data.

**Must not:**

- Implement API route handlers or JSON file persistence.
- Change the firmware protocol without coordinating with Person 3 and Person 4.
- claim moisture is directly measured by the DS18B20 or DHT22.

**Definition of done:** dashboard works with mock API responses, then with the real API; calculations have tests or clearly reproducible test cases; source and estimate labels are visible; batch card prints correctly.

### Person 2 — Landing Page

**Owns:**

```text
src/app/(marketing)/**
src/components/landing/**
```

**Responsibilities:**

- Build the public landing page at `/`.
- Create the hero section, problem statement, product explanation, how-it-works section, benefits, prototype/limitations section, and CTA to `/dashboard`.
- Use the shared Tailwind theme and shared shadcn components where appropriate.
- Use Magic UI selectively for visual polish; keep the page fast and readable.
- Ensure the page is responsive on mobile and desktop.
- Keep all claims evidence-conscious: describe Alaichi as a prototype / decision-support tool, not a certified quality system.

**Must not:**

- Edit `src/app/layout.tsx`, `src/app/globals.css`, dashboard routes, API routes, shared contracts, or backend logic.
- Add a second navigation system that conflicts with the shared app shell. A marketing-specific header belongs inside the marketing route group.
- invent field-validation results, customer testimonials, savings figures, or accuracy claims.

**Definition of done:** `/` renders as a polished responsive landing page; CTA navigation works; no dashboard or API files are modified; page copy accurately describes prototype capabilities and limitations.

### Person 3 — Backend + Server

**Owns:**

```text
src/app/api/**
src/lib/server/**
```

**Responsibilities:**

- Implement API route handlers for health, batches, readings, weights, anchors, and simulation ingestion.
- Implement Zod schemas for every incoming payload.
- Implement device-key authentication for live sensor ingestion.
- Add server-side timestamps and server-controlled `source` values.
- Implement JSON persistence with a serialized write queue / lock to prevent concurrent writes from corrupting files.
- Validate batch existence, non-negative weights, moisture bounds, and duplicate device readings.
- Keep GET endpoints uncached (`dynamic = "force-dynamic"` or appropriate no-store behaviour).
- Return consistent JSON errors and HTTP status codes.
- Coordinate contract changes with Person 1 before implementation changes.

**Must not:**

- Put physics calculations inside API route files; call Person 1's shared physics module when server-side calculations are needed.
- edit dashboard components, landing-page components, or firmware.
- trust a device-supplied `source` or timestamp.
- expose secrets in API responses or logs.

**Definition of done:** API routes pass valid and invalid payload tests; live data is stored with server timestamps; simulation data remains labelled as simulation; repeated writes do not lose data; device requests require the configured key.

### Person 4 — IoT + MicroPython

**Owns:**

```text
firmware/**
scripts/serial-bridge.js
```

**Responsibilities:**

- Flash a compatible MicroPython build to the ESP32-S3.
- Wire and verify the DS18B20 and DHT22.
- Implement the MicroPython sensor drivers / imports and sensor acquisition.
- Reject invalid DS18B20 values (including disconnected `-127` and the power-on `85.0` sentinel) rather than sending them as valid air temperature.
- Handle DHT22 read failures without crashing the whole sampling loop; send humidity as `null` when unavailable.
- Evaluate the agreed temperature bands locally and control the buzzer and three LEDs.
- Connect to 2.4 GHz Wi-Fi and POST the locked JSON payload every 10 seconds.
- Print one JSON object per line to serial so the laptop bridge can be used if Wi-Fi POST fails.
- Implement and test the Node serial bridge fallback.
- Keep credentials in local device configuration; never commit Wi-Fi passwords or device keys.

**Must not:**

- change the API payload field names without approval from Person 1 and Person 3.
- make the device depend on the dashboard for alerts.
- connect mains voltage, relays, or kiln-control actuators as part of this MVP.
- place the DHT22 directly in flame, high-temperature exhaust, or heavy smoke. Follow sensor operating limits and use a suitable sampling position.

**Definition of done:** both sensors can be read repeatedly; invalid values are handled; local alerts work with Wi-Fi off; JSON output matches the API contract; HTTP delivery works over the local network or the serial bridge.

---

## 5. Repository and folder structure

Use this structure. Create files as needed, but keep ownership boundaries intact.

```text
alaichi/
│
├── Context.md                         # this file; shared source of truth
├── README.md
├── .env.example
├── .env.local                         # local only; never commit
├── .gitignore
├── package.json
│
├── firmware/                          # Person 4 only
│   ├── main.py
│   ├── config.py                      # local device secrets; commit template only
│   ├── sensors.py
│   ├── alerts.py
│   ├── network.py
│   ├── drivers/
│   │   ├── onewire.py
│   │   └── ds18x20.py
│   └── README.md
│
├── scripts/                           # Person 4 only
│   └── serial-bridge.js
│
├── docs/
│   ├── api-contract.md                 # API contract copied from Section 6
│   └── hardware-notes.md
│
├── data/                              # runtime JSON data; not committed
│   └── .gitkeep
│
└── src/
    ├── app/
    │   ├── layout.tsx                  # Person 1
    │   ├── globals.css                 # Person 1
    │   ├── (marketing)/                # Person 2
    │   │   ├── layout.tsx
    │   │   └── page.tsx                # route: /
    │   ├── (app)/                      # Person 1
    │   │   ├── layout.tsx
    │   │   ├── dashboard/page.tsx      # route: /dashboard
    │   │   ├── batches/page.tsx        # route: /batches
    │   │   ├── batches/[id]/page.tsx   # route: /batches/:id
    │   │   └── card/[id]/page.tsx      # route: /card/:id
    │   └── api/                        # Person 3
    │       ├── health/route.ts
    │       ├── batches/route.ts
    │       ├── batches/[id]/route.ts
    │       ├── readings/route.ts
    │       ├── weights/route.ts
    │       ├── anchor/route.ts
    │       └── sim/route.ts
    │
    ├── components/
    │   ├── landing/                    # Person 2
    │   ├── dashboard/                  # Person 1
    │   ├── shared/                     # Person 1; coordinate before shared edits
    │   └── ui/                         # generated shadcn components; Person 1 maintains
    │
    ├── lib/
    │   ├── contracts.ts                # Person 1; shared data types
    │   ├── physics.ts                  # Person 1
    │   ├── simulator.ts                # Person 1
    │   ├── client/                     # Person 1; browser API helpers
    │   └── server/                     # Person 3; storage, validators, auth
    │       ├── storage.ts
    │       ├── validators.ts
    │       └── device-auth.ts
    │
    └── tests/                          # owned by the person who owns the tested module
```

### App Router route-group rule

`(marketing)` and `(app)` are route groups. Their names do not appear in the URL. The marketing page is `/`; the dashboard is `/dashboard`. Do not create a second `src/app/page.tsx` alongside `(marketing)/page.tsx`.

### Shared files

Only Person 1 edits the root layout, global CSS, shared UI components, and shared contract types. Other people should request changes rather than modifying those files concurrently.

---

## 6. Locked API contract

**This section is the interface agreement between firmware, backend, physics, and dashboard. Do not rename fields casually.**

### 6.1 Live sensor reading: ESP32 → `POST /api/readings`

Request headers:

```http
Content-Type: application/json
X-Device-Key: <DEVICE_API_KEY>
```

Request body:

```json
{
  "batchId": "B-LIVE",
  "deviceId": "alaichi-01",
  "seq": 1,
  "T": 49.3,
  "RH": 68.2,
  "dhtT": 34.1
}
```

Field definitions:

| Field | Type | Meaning |
|---|---|---|
| `batchId` | string | Active batch identifier |
| `deviceId` | string | Stable ESP32 device identifier |
| `seq` | integer | Incrementing reading number for the device session |
| `T` | number | DS18B20 temperature in °C; primary temperature for band calculations |
| `RH` | number or `null` | DHT22 relative humidity in percent |
| `dhtT` | number or `null` | DHT22 secondary temperature in °C |

Server additions (never trusted from device input):

```json
{
  "ts": 1796450000000,
  "source": "live"
}
```

- `ts` is the server's Unix epoch timestamp in milliseconds.
- `source` is assigned by the server and is `live` for this endpoint.
- A device must not be able to submit `source: "live"` or choose the authoritative server timestamp.
- `T` must be finite and within the DS18B20's supported measurement range. Firmware must reject known sentinel/error values before sending.
- `RH` must be between 0 and 100, or `null` when the DHT22 read fails.
- `dhtT` must be finite or `null`.
- A failed humidity read must not discard a valid DS18B20 temperature reading.

### 6.2 Weight entry: `POST /api/weights`

```json
{
  "batchId": "B-LIVE",
  "grams": 125.5,
  "demoInput": false
}
```

- `grams` must be a finite positive number.
- The first valid weight recorded for a batch is its starting weight.
- `demoInput` marks manually entered demonstration data; it is not a measurement-quality claim.
- Server adds `ts` in epoch milliseconds.

### 6.3 Moisture-meter anchor: `POST /api/anchor`

```json
{
  "batchId": "B-LIVE",
  "grams": 125.5,
  "moisture": 0.80
}
```

- `grams` is the sample weight in grams at the moment the handheld meter reading is taken.
- `moisture` is a fraction from `0` to `1`, **not a percentage number**. Example: 80% is `0.80`.
- Server adds `ts`.
- The anchor fixes the estimated dry mass for subsequent calculations, subject to the handheld meter's own error.

### 6.4 Create batch: `POST /api/batches`

Minimum request:

```json
{
  "id": "B-LIVE",
  "source": "live"
}
```

The server validates the identifier, creates the batch, and adds `startedAt`. If the application chooses to generate IDs on the server, it must return the generated ID and the UI/device configuration must use that ID consistently.

### 6.5 Batch list and detail

- `GET /api/batches` returns a list of batch summaries.
- `GET /api/batches/[id]` returns the batch, readings, weights, anchor, and computed metrics needed by the UI.
- All GET responses must be fresh for the local demo. Disable static caching for these endpoints.

### 6.6 Simulator

`POST /api/sim` generates or imports a simulated batch. All generated readings and weights must be marked as `source: "sim"` / simulation data by the server. The simulator must never write fake data into a live batch.

### 6.7 Health

`GET /api/health` returns a small response such as:

```json
{
  "ok": true,
  "service": "alaichi-api"
}
```

### 6.8 Common response and error behaviour

- Use JSON for success and error responses.
- `400` for invalid request data.
- `401` for a missing or invalid device key on protected device ingestion.
- `404` for a batch that does not exist.
- `409` for duplicate readings or conflicting batch state when appropriate.
- `500` for unexpected server errors. Do not return stack traces or secrets to the browser/device.

---

## 7. Physics and data interpretation rules

The physics module is owned by Person 1. The backend and dashboard must use the same shared calculations where practical.

### 7.1 Temperature bands

| Band | Rule | Display status |
|---|---|---|
| Low | `T < 45` | Amber |
| Main | `45 <= T <= 55` | Green |
| Final | `55 < T <= 65` | Amber |
| Over | `T > 65` | Red |

These are proposed literature-based demonstration bands. They require confirmation with local practitioners before production use. Do not describe them as universally validated safety limits.

### 7.2 Band duration and data gaps

- Readings are ordered by timestamp.
- Each reading's temperature is considered held until the next reading.
- A gap greater than 1 minute is counted as a data gap and is **not** added to temperature-band duration.
- Track minutes in main, final, and over-temperature bands, total gap minutes, and maximum observed temperature.
- Do not silently interpolate long missing intervals.

### 7.3 Weight remaining

```text
weightRemainingPercent = (currentWeight / initialWeight) * 100
```

This is a measured-weight calculation, assuming valid scale entries. It is not the same as moisture percentage.

### 7.4 Moisture from an anchor

```text
dryMass = anchorGrams * (1 - anchorMoistureFraction)
currentMoisture = 1 - (dryMass / currentWeight)
targetWeightAt11Percent = dryMass / (1 - 0.11)
```

- If calculated moisture is negative or physically invalid, return `null` and display an explanation rather than forcing a value.
- Show the anchor weight, moisture fraction, and timestamp in batch details.
- Do not present a calculated value as a direct sensor measurement.

### 7.5 Moisture without an anchor

- Use the assumed initial moisture range of 75–85% only as a clearly labelled estimate.
- Display weight remaining as the primary measured metric.
- Display the moisture/target-weight range with a visible `ESTIMATED — NO METER ANCHOR` label.
- Do not collapse the range or show a falsely precise single moisture value.

### 7.6 Excluded calculations

Do not implement VPD, Lewis ETA, dT/dt-based drying predictions, heat-dose, or fitted drying constants in this MVP. These were deliberately dropped from the current scope.

---

## 8. Hardware and firmware requirements

### 8.1 Pin plan (ESP32-S3 example)

Verify the exact development board and exposed GPIOs before wiring. The following are the planned pins, not a guarantee for every ESP32-S3 board variant.

| Component | GPIO |
|---|---:|
| DS18B20 DATA | 4 |
| DHT22 DATA | 5 |
| Buzzer | 6 |
| Green LED | 7 |
| Amber LED | 15 |
| Red LED | 16 |

### 8.2 Electrical requirements

- DS18B20: VDD to 3.3 V, GND to GND, DATA to its GPIO, and a 4.7 kΩ pull-up between DATA and 3.3 V (unless the breakout already contains one).
- DHT22: power and logic levels must match the module; check whether the breakout includes a pull-up resistor.
- LEDs: use an approximately 220 Ω series resistor for each LED.
- Buzzer: if its current exceeds what a GPIO can safely supply, use a suitable transistor driver. Confirm whether the buzzer is active-high or active-low.
- Power the prototype from a suitable USB supply or power bank. Do not connect mains wiring as part of this prototype.

### 8.3 Sensor handling

- DS18B20 `-127` generally indicates a disconnected/unreadable device; reject it.
- DS18B20 `85.0` can be its power-on default value if conversion was not completed; reject/retry it rather than treating it as a valid reading.
- Allow the DS18B20 conversion time required by its configured resolution (up to 750 ms at 12-bit resolution).
- DHT22 should not be read faster than its recommended interval; the planned 10-second sample interval is adequate.
- A DHT22 humidity failure should produce `RH: null` and must not crash the main loop if the DS18B20 value is valid.
- Keep the DHT22 at a cooler, suitable sampling point, away from direct smoke/flame and outside its rated operating conditions.
- Do not describe the DS18B20 or DHT22 as measuring the moisture of the pods.

### 8.4 Local alert behaviour

Firmware applies the same temperature bands as Section 7.1. The buzzer should activate only after **three consecutive valid readings above 65°C** (approximately 30 seconds at a 10-second interval). The exact alert behaviour should be easy to adjust in `firmware/alerts.py`.

The LEDs indicate the latest valid temperature band. On invalid primary temperature, show a sensor-fault indication chosen by the firmware developer and document it; do not display an ordinary green/OK state.

### 8.5 Connectivity and fallback

- ESP32 connects to a 2.4 GHz Wi-Fi network.
- Laptop runs Next.js on a LAN-accessible host, e.g. `0.0.0.0:3000`.
- Use the laptop's LAN IPv4 address in firmware, not `localhost`.
- Allow the development port through the laptop firewall and confirm client-to-client traffic is allowed by the hotspot/router.
- Print each payload as one JSON line to serial even when Wi-Fi POST is enabled.
- If Wi-Fi POST fails, the device must keep sampling and local alerts must continue.
- The Node serial bridge may forward JSON lines to the same `/api/readings` endpoint. It must not bypass server-side validation or device authentication.

---

## 9. UI and product requirements

### 9.1 Dashboard (`/dashboard`)

Must include:

- Clear data-source badge: `LIVE` or `SIMULATION`.
- Current DS18B20 temperature and sensor label.
- DHT22 humidity and secondary temperature, including an unavailable state.
- Current temperature-band status.
- Temperature gauge or equivalent status indicator.
- Temperature history chart with the proposed bands visible.
- Minutes in main, final, and over-temperature bands.
- Data-gap duration / connection status.
- Alert log.
- Batch weight entry and weight remaining percentage.
- Optional handheld moisture-meter anchor form.
- Estimated moisture range when no anchor exists; anchored estimate when an anchor exists.
- Clear demo-input flags for manually entered demonstration values.

### 9.2 Batch details (`/batches/[id]`)

Must include:

- Batch identifier, source, and start time.
- Readings and temperature summary.
- Weight history and initial/latest weight.
- Weight remaining percentage.
- Anchor details, if present.
- Moisture estimate/range with explanatory labels.
- Alerts and data gaps.
- Link to the printable card.

### 9.3 Printable batch card (`/card/[id]`)

Must include:

- Batch ID and date/time.
- LIVE or SIMULATION source.
- Duration and data coverage / gaps.
- Minutes per temperature band and maximum observed temperature.
- Initial and latest recorded weights.
- Weight remaining percentage.
- Anchored moisture estimate or labelled assumed range.
- DEMO INPUT flags where applicable.
- Footer: **“Decision-support record, not a quality certificate.”**

A SHA-256 summary hash is optional and lower priority than the core card. If included, do not claim it proves that sensor readings were genuine or unmodified at the source.

### 9.4 Landing page (`/`)

Must include:

- Clear explanation of the cardamom-drying problem.
- Alaichi's monitoring and batch-recording approach.
- Simple hardware-to-dashboard workflow.
- Benefits described as intended benefits, not proven results.
- Prototype status and limitations.
- CTA to open `/dashboard`.

---

## 10. Local development setup

### 10.1 Prerequisites

- Node.js LTS compatible with the chosen Next.js version.
- npm.
- Git.
- Python/MicroPython tooling for the ESP32-S3.
- Thonny or another serial REPL / device uploader.
- ESP32-S3, DS18B20, DHT22, buzzer, LEDs, resistors, and appropriate USB power.

### 10.2 Create the Next.js app (once)

Run once from the team workspace:

```bash
npx create-next-app@latest alaichi --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd alaichi
npx shadcn@latest init
npm install zod recharts lucide-react
```

Install Magic UI components selectively through its documented component/registry workflow. Add Tremor components only after confirming the chosen package/components are compatible with the installed Tailwind version. Do not install duplicate chart libraries without a reason; Recharts is the baseline chart dependency.

### 10.3 Run locally

```bash
npm run dev -- --hostname 0.0.0.0
```

Open `http://localhost:3000` on the laptop. For the ESP32, use `http://<LAPTOP_LAN_IP>:3000`.

### 10.4 Environment variables

Create `.env.local` locally:

```env
DEVICE_API_KEY=replace-with-a-long-random-local-key
```

Create `.env.example` with placeholders only:

```env
DEVICE_API_KEY=replace-me
```

Never commit `.env.local`, Wi-Fi credentials, or real device keys. The backend must reject protected ingestion requests when the expected key is not configured; do not silently allow unauthenticated ingestion in a supposedly protected mode.

### 10.5 Data directory

The backend stores local JSON files in `data/`. Add `data/*.json` to `.gitignore` and keep only `data/.gitkeep` in Git. Use a serialized write queue/lock around writes so concurrent requests cannot corrupt the files.

---

## 11. Parallel development and Git workflow

### 11.1 Ownership rule

Work only in your assigned folders. If a change requires another person's file, open an issue/message describing:

1. The exact file and requested change.
2. Why the change is necessary.
3. The expected interface or code change.

The file owner makes the change or explicitly delegates it. Do not resolve conflicts by silently overwriting another person's work.

### 11.2 Recommended branches

```text
main
├── feat/lead-dashboard-physics     # Person 1
├── feat/landing-page               # Person 2
├── feat/backend-api                # Person 3
└── feat/esp32-micropython           # Person 4
```

Each person commits only their own work. Merge through pull requests or reviewed merges. Person 1 coordinates integration into `main`.

### 11.3 Commit messages

Use clear conventional-style messages:

```text
feat(dashboard): add live temperature cards
feat(landing): build product hero section
feat(api): add sensor readings endpoint
feat(firmware): add DS18B20 acquisition
fix(physics): exclude long data gaps
```

### 11.4 Integration order

1. Person 1 publishes and freezes `src/lib/contracts.ts` plus this API contract.
2. Person 3 creates `/api/health` and `/api/readings` and tests them using a manual JSON request.
3. Person 4 produces valid sensor JSON over serial, then verifies HTTP POST to the laptop API.
4. Person 1 builds dashboard components against the fixed contract using mock data, then connects them to GET endpoints.
5. Person 1 completes physics calculations and simulation; Person 3 integrates simulation ingestion and batch persistence.
6. Person 2 completes the landing page independently and adds a CTA to `/dashboard`.
7. Team runs the complete flow and fixes integration issues.

### 11.5 Avoid overlapping setup edits

Only one person should modify `package.json`, lockfiles, shadcn configuration, Tailwind configuration, or TypeScript configuration at a time. Person 1 is the owner for shared frontend tooling. Other contributors request a dependency or configuration change before adding it.

---

## 12. Testing and acceptance criteria

### Firmware / IoT

- [ ] ESP32-S3 boots and runs the selected MicroPython build.
- [ ] DS18B20 is detected and returns plausible readings.
- [ ] Disconnected / sentinel DS18B20 values are rejected.
- [ ] DHT22 returns humidity and secondary temperature, or `null` on read failure.
- [ ] Sampling cadence is approximately 10 seconds.
- [ ] LEDs reflect the latest valid temperature band.
- [ ] Buzzer activates after three consecutive valid readings above 65°C.
- [ ] Local alerts continue when Wi-Fi is disabled.
- [ ] JSON serial line matches Section 6.1.
- [ ] HTTP POST reaches the laptop API, or serial bridge successfully forwards readings.

### Backend

- [ ] `GET /api/health` responds successfully.
- [ ] Valid sensor payload is accepted with correct device key.
- [ ] Missing/incorrect device key is rejected.
- [ ] Invalid temperature, humidity, sequence, or identifiers are rejected.
- [ ] Server assigns `ts` and `source`.
- [ ] DHT22 `null` values are accepted.
- [ ] Weight and anchor endpoints validate their inputs.
- [ ] Batch GET returns data in the agreed shape.
- [ ] Multiple writes do not overwrite one another.
- [ ] Simulation data remains labelled `sim`.

### Physics

- [ ] Boundary tests exist for 45°C, 55°C, and 65°C.
- [ ] Readings are ordered before duration calculations.
- [ ] Gaps longer than one minute are excluded from band minutes and tracked separately.
- [ ] Weight remaining is computed from recorded weights.
- [ ] Anchor calculation uses a moisture fraction (e.g. `0.80`, not `80`).
- [ ] No-anchor output remains a range and is labelled estimated.
- [ ] Invalid derived moisture returns `null` rather than a fabricated value.

### Dashboard / landing page

- [ ] Dashboard displays LIVE and SIMULATION sources distinctly.
- [ ] Missing humidity is represented as unavailable, not zero.
- [ ] Measured weight and estimated moisture have different labels.
- [ ] Alerts, graph, counters, and batch history use API data.
- [ ] Weight and anchor forms submit valid payloads.
- [ ] Batch card prints and includes the decision-support disclaimer.
- [ ] Landing page is responsive and does not make unsupported claims.

---

## 13. Demo flow and operational limitations

### Suggested demo sequence (90–120 seconds)

1. Explain the cardamom-drying problem in one sentence using only sourced figures.
2. Warm the DS18B20 probe carefully with a hair dryer or another controlled low-risk heat source. State that this is a **bench demonstration, not a real kiln test**.
3. Show the live temperature reading, changing band, LED, and buzzer behaviour. Do not deliberately exceed a sensor or component's rated limits.
4. Enter two example weights and mark them as demo inputs. Show measured weight remaining and the labelled assumed moisture range.
5. Enter a handheld moisture-meter anchor and show the estimate recalculating.
6. Play the 24-hour simulation with a visible SIMULATION badge.
7. Show the printable batch card and the limitations footer.

### Limitations to disclose

- The temperature probe measures its own location near the pods, not the internal moisture of the pods.
- The DHT22 is at a cooler sampling point and may not represent conditions at every point in a kiln.
- Proposed temperature bands need local practitioner confirmation.
- Moisture is estimated from batch weight and assumptions or calibrated with a handheld meter; it is not continuously sensed by this prototype.
- Simulation drying values are invented for demonstration and are not field observations.
- The system flags monitored conditions; it is not a chemical safety test or quality certificate.
- No field validation has been completed yet.

---

## 14. AI coding-agent instructions

Every AI coding agent must follow these instructions:

1. Read this entire `Context.md` before generating or editing code.
2. Work only in the assigned person's folders.
3. Inspect the existing code before creating or replacing files. Do not overwrite working code blindly.
4. Follow the locked API contract and field names exactly.
5. Write maintainable, idiomatic, typed code with small, understandable functions.
6. Do not add unnecessary abstractions, dependencies, frameworks, AI agents, ML models, or infrastructure.
7. Do not invent sensor readings, validation results, physical measurements, research citations, or product capabilities.
8. Handle errors and missing sensor values explicitly. Never silently replace missing data with zero.
9. Add tests or reproducible manual test steps for important calculations and endpoints.
10. Explain every new dependency and obtain Person 1's approval before changing shared project configuration.
11. Do not put secrets in source code, logs, screenshots, commits, or generated documentation.
12. Do not rename shared files, endpoints, types, or payload fields without approval from Person 1 and Person 3; Person 4 must also agree for firmware-facing changes.
13. Before finishing a task, run the relevant formatter, linter, type checker, and tests available in the repository. Report commands and results honestly. Do not claim checks passed if they were not run.
14. Summarize files changed, decisions made, known limitations, and the next integration dependency.
15. Prefer project-specific, reviewed implementation over generic AI-generated boilerplate. The human owner must understand, test, and approve code before merging it.

### Required handoff format from each AI agent

```text
OWNER:
TASK:
FILES CREATED / MODIFIED:
IMPLEMENTATION SUMMARY:
API / TYPE CONTRACTS USED:
COMMANDS RUN:
TEST RESULTS:
KNOWN LIMITATIONS:
DEPENDENCIES / BLOCKERS:
NEXT HANDOFF:
```

---

## 15. First tasks — start in parallel

### Person 1

1. Create the repository and Next.js project (one person only should run project scaffolding).
2. Create `src/lib/contracts.ts` from Section 6 and commit it as the shared contract.
3. Implement `src/lib/physics.ts` with boundary and data-gap tests.
4. Create the dashboard shell and mock-data cards.

### Person 2

1. Wait for the initial project scaffold and shared theme to exist.
2. Create `src/app/(marketing)/layout.tsx` and `src/app/(marketing)/page.tsx`.
3. Build sections in `src/components/landing/`.
4. Keep all copy aligned with Sections 1 and 9.4.

### Person 3

1. Create `src/app/api/health/route.ts`.
2. Create Zod validators in `src/lib/server/validators.ts`.
3. Implement `src/lib/server/storage.ts` with serialized JSON writes.
4. Implement `POST /api/readings` and test it with a manual JSON request.
5. Add the remaining endpoints after the reading contract works.

### Person 4

1. Verify the exact ESP32-S3 board model and GPIO availability.
2. Flash MicroPython and verify imports.
3. Read the DS18B20 and DHT22 independently before networking.
4. Print a JSON line matching Section 6.1.
5. Test local alerts with controlled bench conditions.
6. Connect to the laptop API; implement the serial bridge fallback.

### First integration checkpoint

The first milestone is achieved when a real DS18B20 reading reaches `POST /api/readings`, passes backend validation, is stored, and appears on `/dashboard` with a `LIVE` badge. Everything else is secondary until this path works.

---

**Project principle:** Build a reliable, honest, working monitoring prototype. A small feature that is measured, tested, and explained correctly is more valuable than a large feature that only works in a mockup.
