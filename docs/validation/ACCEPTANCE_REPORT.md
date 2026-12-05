# ALAICHI — Integration & Acceptance Report

**Date:** 2026-12-05  
**Scope:** Two-hour vertical slice verification (Agents 00–08)  
**QA Boundary:** No production application code, contracts, or package manifests were modified by Agent 08.

---

## 1. Environment & Versions

- **OS:** Windows
- **Node.js:** `v26.12.1`
- **Frontend (`frontend/`):** Next.js `16.5.0` (Turbopack), React `19.3.1`, TypeScript `^5`, Zod `^4.6.7`, Recharts `^3.11.3`
- **Landing (`landing/`):** Next.js `16.5.0`, React `19.3.1`, TypeScript `^5` (`node_modules` not yet installed in `landing/`)
- **Firmware (`firmware/` & `scripts/`):** MicroPython files (`main.py`, `sensors.py`, `alerts.py`, `buffer.py`, `wifi_client.py`, `config.py`, `config.example.py`) and Node serial bridge (`scripts/serial-bridge/`, `scripts/serial-bridge.js`) present.

---

## 2. Commands Run & Actual Results

| Check | Command | Result | Notes |
|---|---|---|---|
| Frontend TypeScript | `cd frontend; npx tsc --noEmit` | **PASSED** (`exit 0`) | Zero type errors across UI, API, domain, copilot, passport, and contracts. |
| Frontend ESLint | `cd frontend; npm run lint` | **PASSED** (`exit 0`) | Zero lint errors or warnings. |
| Domain Unit Tests | `node --test .next/domain-test/domain/__tests__/domain.test.js` | **PASSED** (`9/9`) | Boundaries, 10s intervals, `maxGapSeconds` vs `+1s`, `RH: null`, out-of-order/duplicate packets, coverage, sample IDs, invalid weights, impossible moisture, alert primitives. |
| Copilot Unit Tests | `node --test .next/copilot-test/copilot/__tests__/copilot.test.js` | **PASSED** (`9/9`) | Normal readings, over-profile, single-spike rejection, stale telemetry, `RH: null`, invalid DS18B20, missing anchor, deduplication, acknowledgement events. |
| Passport Unit Tests | `node --test .next/passport-test/passport/__tests__/passport.test.js` | **PASSED** (`3/3`) | Evidence statuses, missing warnings, parent/child lineage, exact disclaimer. |
| Integration Acceptance & Failure Tests | `node --require ../tests/integration/register-alias.cjs --test .next/integration-test/tests/integration/acceptance.test.js` | **PASSED** (`2/2` suites) | Real Route Handlers: `/api/health`, `/api/batches`, `/api/readings`, `/api/sim`, `/api/devices/[id]/health`, `/api/copilot/run`, `/api/recommendations/[id]/acknowledge`, `/api/weights`, `/api/anchor`, `/api/batches/[id]/events`, `/api/inspection`, `/api/lab-evidence`, `PATCH /api/batches/[id]`, `/api/batches/[id]/passport`; failure checks (`401`, `400`, `404`, `409`, `-127` sentinel). |
| App Independence Check | `Get-ChildItem -Path landing\src -Recurse -Include *.ts,*.tsx \| Select-String -Pattern "frontend"` | **PASSED** (`0` matches) | `landing/` does not import from `frontend/`. |
| Frontend Production Build | `cd frontend; npm run build` | **FAILED** (`exit 1`) | Turbopack failed with `connect EACCES 127.0.0.1:52801` (Windows loopback socket restriction on Turbopack PostCSS worker). |
| Landing TypeScript / Build | `cd landing; npx tsc --noEmit` | **NOT RUN** | `landing/node_modules` is not installed (`Test-Path landing\node_modules` = `False`). |
| Physical ESP32-S3 Hardware & Serial Bridge | — | **NOT RUN** | Physical ESP32-S3 / DS18B20 / DHT22 hardware bench test was not executed in this software QA environment. |

---

## 3. Reproduction Notes for Blocked / Unrun Checks

1. **Frontend Production Build (`connect EACCES 127.0.0.1:52801`):**
   - Run `cd frontend; npm run build` on the target demo laptop outside restricted loopback socket policies, or test `npm run dev -- --hostname 0.0.0.0`.
2. **Landing App Verification:**
   - Run `cd landing; npm install; npx tsc --noEmit; npm run build` (requires npm registry access).
3. **Hardware Bench Test:**
   - Flash `firmware/` to ESP32-S3, configure `firmware/config.py` with LAN IPv4 and `DEVICE_API_KEY`, and verify 10-second `POST /api/readings` + offline buzzer/LEDs + `scripts/serial-bridge.js` fallback.

---

## 4. LIVE vs SIMULATION Status

- `POST /api/readings` strictly assigns `source: "live"` and server `ts`/`receivedAt`, protected by `X-Device-Key` (`401` when missing/invalid).
- `POST /api/sim` strictly assigns `source: "sim"` and creates separate simulation batches; simulated data is never mixed into `LIVE` batches.
- `DEMO PROFILE` (`demo_only`, `45–55°C` main, `55–65°C` finish) is visibly labelled and never presented as a universal Nepal standard or certified food-safety limit.

---

## 5. Known Limitations & Unresolved Risks

- **No field validation or lab certification:** Current prototype has not been field-validated in a production cardamom kiln. Software records cannot prove volatile oil, PAH, aflatoxin, pesticide, or microbial safety.
- **Single-probe boundary:** DS18B20 measures only its local probe position; DHT22 measures air RH/secondary temperature at a cooler point and is never pod moisture.
- **Legacy `contracts.ts`:** `frontend/src/lib/contracts.ts` remains alongside `frontend/src/lib/contracts/index.ts` for backward compatibility with older imports.
- **Turbopack loopback socket in current environment:** `next build` failed on `127.0.0.1:52801` `EACCES`; verify `next dev` / `next build` on the presentation machine.

---

## 6. Go / No-Go Recommendation for Demo

**CONDITIONAL GO** for software demonstration:
- **Core vertical slice is verified:** TypeScript (`0` errors), ESLint (`0` errors), Domain (`9/9`), Copilot (`9/9`), Passport (`3/3`), and End-to-End API Integration (`2/2` suites) all pass.
- **Before live stage demo:**
  1. Run `cd landing; npm install && npm run build` if presenting the landing site.
  2. Start `cd frontend; npm run dev -- --hostname 0.0.0.0` on the demo laptop and verify `http://localhost:3000/dashboard` loads in the browser.
  3. Confirm ESP32-S3 hardware bench test (Wi-Fi POST + offline buzzer/LEDs + serial fallback) on the physical board.
