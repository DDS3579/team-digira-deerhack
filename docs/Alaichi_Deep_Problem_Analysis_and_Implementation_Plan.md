# ALAICHI
## Deep Problem Analysis & Technical Implementation Plan

**Working product definition:** A low-cost smart-curing, quality-evidence and lot-traceability system for Nepalese large black cardamom (*Amomum subulatum*).

**Build horizon:** 2-hour core implementation, with a third hour reserved for integration, validation and demo hardening.

**Primary design principle:** Improve the consistency and evidential quality of the curing process. Do not pretend that a temperature dashboard can certify a food product.

---

# 1. The core decision

Alaichi should not be positioned as “an IoT dashboard that monitors a cardamom kiln.” That is too small a problem and too easy to copy.

The stronger problem is:

> **Nepalese large black cardamom moves through a fragmented, smallholder-heavy curing and trading chain. Curing conditions and post-harvest handling vary from batch to batch, while the measurements and traceability needed to prove consistent quality are often missing. This creates avoidable quality loss, weak bargaining power, and difficulty building buyer confidence in higher-value export markets.**

The product should therefore become:

> **Alaichi — Smart Curing Intelligence & Batch Assurance:** an affordable retrofit system that helps operators run a more consistent drying process, records what happened to each batch, captures verified quality evidence, and gives cooperatives, processors and exporters a traceable batch record.

This is a process-improvement and evidence system. It is not a replacement for improved kiln design, a calibrated moisture meter, accredited laboratory testing, food-safety procedures, or an export authority.

## What Alaichi is actually trying to improve

1. **Process consistency:** reduce unexplained differences in temperature exposure and drying progress between batches.
2. **Avoidable loss:** identify overheating, under-drying, over-drying, interrupted monitoring and poor process discipline early enough for an operator to respond.
3. **Moisture confidence:** distinguish measured moisture from an estimate derived from mass loss.
4. **Product evidence:** connect process history to physical inspection, moisture readings and laboratory results.
5. **Traceability:** preserve batch identity and custody from curing through aggregation and packing.
6. **Buyer confidence:** give an exporter a defensible record, rather than a vague claim that the cardamom was “properly dried.”
7. **Affordability:** retrofit existing improved dryers where possible and allow shared/cooperative use rather than requiring every small farmer to buy a costly system.

---

# 2. Correct the market claim before pitching

Do not say simply, “Nepal is the world's biggest cardamom producer.” That mixes together different products and statistical categories.

The FAO/ESCAP 2025 market brief says Nepal ranked fifth in global cardamom production and fourth among cardamom exporters in 2023. It also explains that Nepal exports large black cardamom and that around 99% of the country's large-cardamom exports were destined for India in 2023. Its trade table shows India taking 98.4% of Nepal's cardamom exports in 2024. A separate 2025 Nepal sector study cites Nepal as contributing nearly 70% of global large-cardamom supply, but that number depends on the product definition and underlying source.

**Pitch-safe wording:** “Nepal is one of the world's leading origins for large black cardamom, but most of its export trade is concentrated through India. Better, more consistent processing and stronger batch-level quality evidence can help Nepal capture more value.”

Use the exact ranking only when naming the dataset, year and product category. Do not use a global number without that context.

---

# 3. Understand the complete value chain

Alaichi's technical intervention sits inside a larger chain. We need to understand the hand-offs so we do not design a product that solves only one small part of the problem.

| Stage | What happens | Typical risk / information gap | What Alaichi can contribute |
|---|---|---|---|
| 1. Harvest | Mature capsules are harvested from farms | Harvest maturity and handling vary; batch identity can be lost | Record harvest date, origin area, producer/cooperative reference and initial batch ID |
| 2. Pre-drying / transport | Fresh capsules are moved to a home or community dryer | Time and conditions before curing may vary; wet raw material is heavy | Record intake time, initial weight and operator notes |
| 3. Curing / drying | Capsules are dried in a bhatti or improved dryer | Uneven heat, smoke exposure, inconsistent duration, uncertain endpoint | Monitor process conditions, alert on deviations, record the actual profile |
| 4. Cooling / conditioning | Dried capsules cool before handling or packing | Re-absorption of moisture or condensation can undermine drying | Record cool-down and moisture check; future storage sensor can monitor room conditions |
| 5. Cleaning / tail cutting / grading | Capsules are cleaned and separated by size, appearance and defects | Manual assessment can vary; lots can be mixed | Record grade observations, foreign matter checks and any sorting activity |
| 6. Storage | Dried material is held before sale | Moisture regain, pests, poor packaging or contaminated storage | Record bag/warehouse identity, packaging date and periodic moisture checks |
| 7. Aggregation | Collectors and traders combine product from multiple producers | Lots can lose origin and process history; mixed quality is hard to trace | Record lot merges and parent batch IDs; preserve lineage |
| 8. Export preparation | Exporter samples, tests, grades, packs and documents the lot | Evidence may be incomplete; requirements differ by buyer and market | Create a batch passport with process log, measurements, lab reports and document checklist |

**Scope boundary:** Alaichi's first product should focus on stages 2–5, with a traceability record that can follow the lot through stages 6–8. It should not claim to solve farm productivity, international trade policy, freight costs, tariffs or market concentration.

---

# 4. Deep problem analysis: why curing is the critical intervention

## 4.1 The curing process is not a single temperature number

Curing is a coupled heat-and-mass-transfer process. Heat enters the capsule bed, moisture moves from the capsule interior to its surface and then into the drying air, and the air carries that moisture out of the dryer. The result depends on more than the air temperature at one sensor location.

Key variables include:

- air temperature at several locations in the dryer;
- temperature distribution through the bed and across trays;
- inlet and exhaust humidity, interpreted alongside temperature;
- airflow and exhaust restriction;
- fuel/combustion quality and smoke exposure;
- bed depth, loading and capsule size;
- turning or mixing practices;
- ambient conditions and the drying stage;
- the moisture content of the incoming capsules;
- the moisture content and quality of the final product.

A single temperature probe can tell us what is happening near that probe. It cannot establish that every capsule in the bed is experiencing the same conditions.

## 4.2 Traditional bhatti limitations

The Nepal National Sector Export Strategy (2017–2021) describes traditional bhattis as wood-fired systems with long drying periods and variable quality. It reports traditional drying around 60°C for 36–48 hours in one description, while other literature describes an optimal curing range of 45–55°C. A separate 2020 study reports that traditional bhattis can require roughly 25–40 hours and about 2.5 kg of fuelwood per kg of dried capsules, with dark/brown colour, smoky flavour, loss of volatile oil, and more charred or cracked capsules.

These values are not a universal recipe. They differ by dryer design, fuel, load, capsule properties and source. That disagreement is itself a product requirement: **Alaichi must support a validated, dryer-specific process profile instead of hard-coding one universal temperature schedule.**

The 2025 sector transformation study reports that traditional wood-fuelled bhattis can cause quality deterioration and post-harvest losses, with uneven heating and smoke exposure reducing market value and shelf life. It also reports that programme-supported improved dryers reduced drying time by about 50% and reduced over-drying losses by 4–5 kg per 100 kg of cardamom dried in the cited intervention context. Treat these as reported programme outcomes, not guaranteed results for every dryer.

## 4.3 Why “more temperature control” is not automatically better

A temperature target is only useful if the target is right for the particular process and the sensor is measuring the relevant location.

- Too much heat can damage colour, aroma, capsule structure and volatile compounds.
- Too little heat or inadequate drying can leave excess moisture and shorten shelf life.
- Uneven airflow can leave wet and over-dried zones in the same batch.
- Smoke and combustion by-products can create quality and compliance concerns.
- A reading from the chamber roof may not represent the product bed.
- Relative humidity changes with temperature; RH alone is not a direct measurement of capsule moisture.

Therefore, Alaichi should report **measured conditions, process deviations, and uncertainty**. It should not announce “the cardamom is export grade” because one temperature stayed inside a band.

## 4.4 The real endpoint problem

A batch should not be declared ready just because a timer reached 24 or 36 hours, or because the chamber temperature looked correct.

The endpoint needs evidence from product condition. Useful signals include:

- a calibrated moisture-meter reading on a representative sample;
- repeatable sample or batch mass measurements;
- a stable, validated weight-loss trend;
- visual inspection for charred, cracked, mouldy or otherwise defective capsules;
- laboratory tests where the buyer or destination market requires them.

A mass-balance estimate can be useful, but only if its assumptions are visible. If dry matter is assumed constant:

`estimated_dry_mass = measured_sample_mass * (1 - measured_moisture_fraction)`

`estimated_current_moisture = 1 - estimated_dry_mass / current_sample_mass`

This is most defensible when the same representative reference sample is weighed repeatedly. If a moisture reading is taken from one handful and mass is tracked for a different bulk lot, the result may be misleading because moisture can vary across the bed. Label this result as a **mass-balance estimate**, not a direct moisture measurement.

---

# 5. The wider export-quality problem

## 5.1 Quality is a bundle of properties

Export quality is not synonymous with dryness. Buyers may care about:

- moisture content and moisture consistency;
- volatile oil and aroma retention;
- capsule size, fullness, colour and uniformity;
- cracked, charred, mouldy or insect-damaged capsules;
- foreign and extraneous matter;
- smoke taint and unwanted odours;
- pesticide residues and other contaminants;
- hygienic handling, storage and packaging;
- reliable origin and lot identity;
- buyer-specific specifications and supporting documents.

Many of these properties cannot be measured by the current ESP32 sensor set.

## 5.2 Nepal's current cardamom pod standard

The Government of Nepal's compiled Mandatory Food and Feed Standards 2082 includes a specification for *Amomum subulatum* cardamom pods. The capsule clause states that extraneous matter must not exceed 5.0%, volatile oil must be at least 1.0% (volume/weight), and no external colour may be added.

Important: the capsule clause shown in that standard does **not** list a moisture limit. Do not silently insert the 12% figure into the Nepal legal standard.

## 5.3 The often-quoted 12% moisture target

The 2017–2021 Nepal export strategy reproduces European Spice Association quality minima that include moisture at a maximum of 12%. A 2020 study describes dried capsules commonly being stored around 11% moisture. These are useful historical/export-quality references, but they are not a replacement for checking the current buyer specification and destination-market rules.

Alaichi should store the source and version of every profile or target. The dashboard should say, for example, “Buyer specification: max 12% moisture — source attached,” rather than presenting 12% as a timeless universal law.

## 5.4 Smoke and contaminant risk

The Nepal export strategy identifies the use of inferior combustibles in traditional bhattis as a possible source of biphenyl and PAH concerns and calls for systematic testing. It recommends traceability and residue testing so buyers can receive trustworthy specifications.

There is an important regulatory nuance: the consolidated EU Regulation 2023/915 entry for PAHs in dried spices explicitly excludes cardamom from the general dried-spice maximum listed in that entry. This does not mean “PAHs never matter” or that all destination markets use the same rule. It means Alaichi must not blindly hard-code the general dried-spice limit as a cardamom rule. Exporter and importer must verify the exact current requirements for the relevant product, market and buyer.

The same principle applies to pesticide residues, mycotoxins, heavy metals and microbiological testing: the app can store lab evidence and remind operators about a buyer's checklist, but it cannot infer these tests from a drying-temperature chart.

## 5.5 Traceability is a commercial capability

The export strategy explicitly discusses batch traceability as a way to help food companies monitor quality and residues across the chain and take focused corrective action. The FAO/ESCAP 2025 brief highlights Nepal's heavy dependence on India and the need to improve post-harvest, certification and export infrastructure.

Alaichi can give an exporter a better record of where a lot came from, how it was processed, what was measured, who handled it, and which laboratory documents are attached. It cannot by itself solve India's dominance as a destination, trade policy or export logistics.

---

# 6. Root-cause map

| Root cause | Observable symptom | Product response | What is outside software's control |
|---|---|---|---|
| Poor or inconsistent dryer geometry | Temperature differences by location | Multi-point logging and dryer-specific process profiles | Rebuilding the physical dryer |
| Uncontrolled combustion / smoke | Smoke taint, darkened pods, possible residues | Log process, flag unsuitable fuel/SOP deviations, support clean-combustion dryer adoption | Removing contamination from finished pods |
| No reliable temperature history | Operator relies on memory or spot checks | Continuous logging, charts, alert events | Correcting a badly placed sensor |
| No representative moisture endpoint | Under/over-drying, rework or inconsistent storage | Moisture anchor, sample-weighing workflow and endpoint checklist | Directly measuring capsule moisture without a suitable meter |
| Variable operator practices | Inconsistent turnings, loading and observations | SOP checklist and operator event log | Replacing training and local expertise |
| No linked batch identity | Lots mix and origin becomes unclear | Unique batch IDs, QR and parent/child lot lineage | Proving the truth of manually entered provenance |
| Weak quality evidence | Buyer cannot compare/process-verify a lot | Batch passport with readings, manual measurements and lab attachments | Issuing a statutory certificate |
| Poor storage/handling | Moisture regain, contamination or pest exposure | Storage event log; future room temperature/RH monitoring | Detecting every storage contaminant with a humidity sensor |
| No price signal for better quality | Farmer has little incentive to adopt improved methods | Provide evidence that can support transparent grading and price-linked quality | Guaranteeing a premium without buyer agreement |

---

# 7. Best solution: a layered smart-curing and batch-assurance system

The strongest cost-effective design has six connected layers.

## Layer A — Physical process improvement

The best sensor platform is still limited if the dryer itself is badly designed.

The long-term product should support, not replace, improved or modular bhattis that have:

- cleaner combustion and reduced smoke exposure;
- more uniform heat distribution;
- controlled airflow and exhaust;
- practical loading capacity for small and medium farmers;
- maintainable local construction and repair;
- a design that suits variable batch sizes.

Alaichi should first retrofit the monitoring layer onto an existing improved dryer. It should not imply that adding sensors converts a traditional smoke-heavy bhatti into an export-grade dryer.

**Commercial idea:** a cooperative or dryer operator leases/shares the monitoring kit among farmers, while the cooperative or trader maintains the batch records. This matches the affordability problem better than expecting every smallholder to buy a full monitoring package.

## Layer B — Sensor and instrumentation layer

### Current prototype

| Signal | Current source | What it tells us | Limitation |
|---|---|---|---|
| Primary temperature | DS18B20 | Temperature near the probe location | One probe cannot prove bed-wide uniformity; probe placement matters |
| Humidity | DHT22 | Relative humidity at a cooler protected sampling point | Not a direct measurement of cardamom moisture; unsuitable for an unprotected hot/smoky zone |
| Secondary temperature | DHT22 | A second local air temperature for comparison | Use as diagnostic comparison, not as the primary reference |
| Time / sequence | ESP32-S3 clock/sequence | Sampling order and missing data | Server should timestamp received readings; device clock may drift |
| Product weight | Operator-entered scale reading | Measured sample or batch mass | Manual entry needs a clear sample identity and time |
| Moisture anchor | Handheld meter entry | One measured moisture value for a defined sample | Meter must be suitable/calibrated for the product; it does not test all quality properties |

### Sensor placement principles

- Place the DS18B20 at a defined and documented sample point near the product bed, not in direct flame.
- The DHT22 must be in a protected, cooler sampling location within its rated operating conditions. Do not place it directly into hot smoke or an environment beyond its specification.
- Record the sensor's physical location in the device configuration. A reading without a location is hard to interpret.
- Add validity and freshness flags. A missing sensor must display “unavailable,” never a fake zero.
- A single DS18B20 must be described as a local temperature measurement, not “the whole kiln temperature.”

### Production upgrade path

Prioritize sensors based on whether they close a real blind spot:

1. **Multiple temperature points** — top/middle/bottom or inlet/product-bed/exhaust, depending on dryer design. This is needed to estimate thermal uniformity.
2. **Protected exhaust temperature + humidity** — helps interpret moisture removal and drying-air condition.
3. **Airflow / differential pressure** — useful where airflow restriction and distribution are a known issue.
4. **A load cell or repeatable reference tray** — supports weight-loss tracking without relying entirely on manual entries.
5. **Storage-room temperature and RH** — detects poor storage environments after drying.
6. **Water activity instrument / laboratory check** — useful for storage and microbiological risk decisions; not a substitute for moisture content.
7. **Calibrated laboratory analysis** — volatile oil, contaminants, residues and other buyer requirements.

Do not buy all of these for the hackathon. Start with the installed sensors and clearly show which future signals are not yet available.

## Layer C — Edge controller and control system

The ESP32 should remain useful without the laptop or internet.

Core responsibilities:

- read sensors at a fixed interval;
- reject invalid readings and mark sensor faults;
- keep a monotonic sequence number;
- evaluate local warning rules;
- operate low-voltage status indicators/buzzer locally;
- buffer recent readings when Wi-Fi is unavailable and forward them later;
- preserve enough information to identify gaps and out-of-order data;
- never rely on a cloud/LLM response for local safety behavior.

### Control strategy: three distinct levels

**Level 1 — Monitoring (current prototype):** read, validate, display and log. This is safe and achievable now.

**Level 2 — Operator advisory (current prototype):** rules identify deviations and suggest that the operator inspect the relevant condition according to the approved local SOP. A human makes the decision and records the response.

**Level 3 — Closed-loop process control (future field-engineered product):** a dedicated deterministic controller can regulate appropriately engineered airflow or ventilation hardware against a validated dryer-specific profile. It must have independent hardware safety limits, manual override, watchdog behavior, sensor-fault handling and a mechanically defined safe state. It must not depend on an LLM or internet connection to stay safe.

Do not automatically feed fuel or control a real kiln's fire in this two-hour prototype. Do not attach a servo to a real bhatti damper for a hackathon demo. A tabletop mock actuator or software simulation can demonstrate the control concept without modifying hot equipment.

### Why not let an AI agent control the kiln?

A language model can misunderstand noisy telemetry, invent an unsuitable recommendation, or fail because of network/API downtime. It is not a certified safety controller.

Use deterministic embedded rules for safety-related behavior and reserve the AI layer for reading records, explaining evidence and preparing operator recommendations. Any future actuator control must be authorized by a separately engineered controller with independent limits.

## Layer D — Process intelligence / Agentic supervisory system

Alaichi can have a genuinely useful “Process Copilot” without giving an LLM control of the kiln.

### MVP: deterministic Process Copilot

In the two-hour build, implement a transparent rules engine. It can feel agentic because it observes the batch, checks context, selects a recommendation, explains why and records the operator's response. It does not need an external model API.

Inputs:

- current batch and process stage;
- recent valid temperature readings;
- current configured process profile;
- temperature-band exposure;
- data coverage and sensor freshness;
- weight records;
- moisture anchor and method;
- recent operator actions.

Tools/functions it may use:

- `getActiveBatch()`
- `getRecentReadings(batchId)`
- `getBatchMetrics(batchId)`
- `getDeviceHealth(deviceId)`
- `getActiveProcessProfile(batchId)`
- `createRecommendation(recommendation)`
- `acknowledgeAlert(alertId, actor)`
- `recordOperatorAction(action)`

Possible recommendation types:

| Condition | Recommendation | Required honesty |
|---|---|---|
| Temperature above the configured profile for repeated valid readings | “Temperature is above this batch's configured range. Inspect the process according to the approved operator SOP.” | Do not invent a universal threshold or direct fuel operation |
| Temperature below the configured profile | “The process is below its configured range. Check sensor placement and the approved process conditions.” | Do not automatically tell an operator to add fuel |
| Data has gone stale | “No recent reading. Check device power, Wi-Fi/serial connection and sensor status.” | Missing data is not a normal reading |
| Primary temperature sensor missing / invalid | “Primary temperature is unavailable. Pause automated interpretation and inspect the sensor.” | Never use DHT22 as an unannounced substitute |
| Moisture anchor missing | “Moisture is not directly verified yet. Record a representative handheld-meter reading before relying on the estimate.” | Do not present estimated moisture as measured |
| Weight trend is inconsistent | “The latest weight differs sharply from the previous trend. Confirm the sample, scale and entry.” | Do not conclude that drying is complete |
| Batch process evidence incomplete | “This batch record is missing one or more required checks.” | It is an evidence checklist, not an export-quality verdict |

Every recommendation should contain:

```ts
{
  ruleId: string;
  severity: "info" | "warning" | "critical";
  title: string;
  observation: string;
  evidence: string[];
  suggestedOperatorCheck: string;
  confidence: "high" | "medium" | "low";
  requiresHumanConfirmation: true;
  createdAt: number;
}
```

### Future LLM agent

Once a field-validated SOP and stable data model exist, an LLM can act as a bounded supervisory assistant:

1. Read the current batch and recent readings.
2. Retrieve the approved recipe and documented operator SOP.
3. Identify a possible deviation, with cited readings and timestamps.
4. Explain the likely cause and the uncertainty.
5. Propose a safe inspection or operator action.
6. Wait for a human to approve or reject it.
7. Record the decision and outcome.
8. Compare the outcome to future batches.

The agent must not invent recipe thresholds, override a safety interlock, declare a product food-safe, claim an export certificate, or write directly to a physical actuator.

## Layer E — Batch quality and export evidence

This is what turns a temperature monitor into a product buyers can use.

### Batch passport

Every batch gets a unique ID and a printable / shareable record. A QR code can open the batch's public or buyer-authorized record.

Minimum contents:

- batch ID and creation date;
- origin district / cooperative / producer reference (avoid collecting unnecessary personal data);
- harvest date and intake date, if known;
- dryer ID and process-profile version;
- initial batch or reference-sample weight;
- all valid sensor readings and source labels;
- total monitored duration and data coverage;
- time in each configured process band;
- maximum and minimum recorded temperature;
- alerts, operator notes and recorded responses;
- moisture measurements with method, value, unit, sample and timestamp;
- weight observations and any mass-balance estimate with its assumptions;
- physical inspection / grade observations;
- laboratory reports (volatile oil, residues, contaminants or other buyer-required tests);
- packaging details and lot parent/child references;
- sign-off / reviewer and report generation timestamp.

### Evidence statuses — not a fake score

Use explicit states such as:

- `PROCESS_LOG_RECORDED`
- `PROCESS_LOG_HAS_GAPS`
- `MOISTURE_MEASURED`
- `MOISTURE_ESTIMATED_ONLY`
- `LAB_REPORT_ATTACHED`
- `BUYER_SPECIFICATION_REVIEWED`
- `TRACEABILITY_INCOMPLETE`
- `REVIEW_REQUIRED`

Do not display “Export Ready,” “Grade A,” “Safe,” or “Certified” unless the appropriate authorized review and required tests actually exist.

### Lot splitting and merging

When a trader combines 3 farmer batches, the new lot should reference all 3 parent batch IDs. If a lot is split into multiple export bags, each child lot should reference the parent. This simple parent/child record is much more valuable than a flashy blockchain label.

Use an append-only event history for corrections: do not silently rewrite a prior operator entry. A correction should say who changed it, when, what was corrected and why.

## Layer F — Exporter / cooperative dashboard

The dashboard should answer operational questions, not just display numbers.

### 1. Overview

- active batch and current process stage;
- current local temperature and its sensor location;
- RH only if the DHT22 reading is valid;
- device health: online / delayed / offline;
- last reading timestamp and reading age;
- monitoring coverage and gap duration;
- temperature exposure summary;
- unresolved alerts;
- quick batch actions.

### 2. Active batch workspace

- batch identity, origin and profile;
- live temperature chart with configured bands;
- recent alerts and operator notes;
- time in each configured band;
- current weight and weight remaining;
- moisture anchor and estimate, with method clearly displayed;
- process-stage checklist;
- activity timeline;
- complete-batch workflow.

### 3. Batch history

- search/filter by batch ID, source, date, operator or status;
- compare process records, data coverage and measured quality evidence;
- show live/simulated/manual/lab source labels;
- open/print batch passports.

### 4. Quality evidence

- moisture meter reading and method;
- inspection/grade details;
- lab document uploads or references;
- buyer specification checklist;
- missing evidence warnings.

### 5. Device health

- ESP32 connection and latest heartbeat;
- sensor availability and last-valid-reading time;
- invalid reading count;
- sequence gaps / duplicate packets;
- firmware version and device ID;
- location in the dryer.

### 6. Storage monitoring (later phase)

- ambient temperature and RH in the storage area;
- periodic moisture / water activity check records;
- packaging and warehouse event log.

---

# 8. What to build in the next two hours

Do not attempt to build the whole commercial platform now. Build one complete, demonstrable vertical slice that proves the core thesis.

## The two-hour scope

### Must build

1. Device readings arrive from ESP32 or serial bridge and are saved with honest `LIVE` source labels.
2. Simulator can create data with explicit `SIMULATION` labels.
3. Active batch can be created, started and completed.
4. Dashboard shows temperature, humidity (if valid), device freshness, temperature profile, data coverage and current alerts.
5. Physics engine calculates time in configured bands, high-temperature exposure, data gaps and weight remaining.
6. Operator can record a weight and a moisture-meter anchor.
7. Moisture estimate is labelled as an estimate and shows the underlying anchor.
8. A basic Process Copilot detects at least: over-profile temperature, below-profile temperature, stale data, missing sensor and missing moisture verification.
9. Operator can acknowledge a recommendation and record what was checked.
10. Printable batch passport contains process history, weights, moisture evidence, alerts, data coverage and limitations.

### Should build if time remains

- QR code linking to the batch passport;
- batch comparison view;
- lot split/merge lineage;
- Nepali/English alert language toggle;
- a small simulated actuator panel showing how a future closed-loop controller would respond to a profile.

### Explicitly do not build in this sprint

- actual autonomous kiln/fire control;
- real actuator connection to a hot kiln;
- a black-box AI prediction of drying completion;
- a made-up quality/export-readiness score;
- a machine-learning model trained on invented data;
- a full exporter ERP, payments, logistics or customs system;
- a blockchain implementation;
- direct claims about PAH, aflatoxin, pesticide or microbial safety from sensor readings.

## Two-hour timeline

| Time | Person 1 — Lead / physics / dashboard | Person 2 — Landing | Person 3 — Backend / server | Person 4 — IoT / MicroPython |
|---|---|---|---|---|
| 0–10 min | Freeze data contract, alert/profile terms and UI screen list | Read problem brief; align landing copy with real problem | Freeze endpoints, batch/event fields and validation | Confirm board, sensor imports, pin map and serial output |
| 10–25 min | Implement shared types and physics calculations | Build page shell and problem/solution structure | Build storage helpers and health endpoint | Read/validate DS18B20 + DHT22 and produce JSON |
| 25–45 min | Build overview and active batch shell using fixtures | Complete hero, problem, solution, process workflow | Implement reading ingestion and batch GET/POST | Add Wi-Fi POST; keep serial fallback working |
| 45–65 min | Add chart, exposure bands, coverage, stale-data states | Add system architecture and impact section | Add weight, moisture-anchor and event endpoints | Add local status LEDs/buzzer and invalid sensor flags |
| 65–85 min | Add rules-based Process Copilot and operator acknowledgement | Responsive layout and accurate claims | Add metrics endpoint / event log / simulator ingestion | Add retry/buffer behavior if achievable; do not block main loop indefinitely |
| 85–105 min | Add batch passport / print layout | Check mobile and desktop, fix copy | Ensure completed batches and records persist | End-to-end test and record a serial backup |
| 105–120 min | Fix integration bugs and freeze features | Final polish and freeze | Test invalid payloads, gaps, duplicates and persistence | Demonstrate live sensor path and offline fallback |

**Third hour:** use it for end-to-end testing, realistic demo data, print formatting, serial/Wi-Fi fallback, one backup video and a rehearsal. Do not add new features in the third hour unless a critical feature is already stable.

---

# 9. Shared technical contract for the build

Keep the existing reading payload compatible. Add fields only when the hardware can actually provide them.

## Sensor reading

```ts
export type SensorReading = {
  batchId: string;
  deviceId: string;
  seq: number;
  T: number;               // DS18B20 temperature, Celsius
  RH: number | null;       // DHT22 relative humidity, percent
  dhtT: number | null;     // DHT22 temperature, Celsius
  ts: number;              // server receive timestamp
  source: "live" | "sim";
  receivedAt: number;
};
```

The ESP32 sends `batchId`, `deviceId`, `seq`, `T`, `RH` and `dhtT`. The server assigns `ts`, `receivedAt` and `source`. Do not accept a device-provided `source: "live"` as proof of liveness.

## Batch

```ts
export type BatchStatus = "draft" | "active" | "completed";

export type Batch = {
  id: string;
  status: BatchStatus;
  source: "live" | "sim";
  createdAt: number;
  startedAt: number | null;
  completedAt: number | null;
  originDistrict?: string;
  cooperativeName?: string;
  dryerId?: string;
  processProfileId: string;
};
```

## Event

```ts
export type BatchEvent = {
  id: string;
  batchId: string;
  type:
    | "batch_started"
    | "weight_recorded"
    | "moisture_anchor_added"
    | "operator_note"
    | "alert_created"
    | "alert_acknowledged"
    | "operator_action_recorded"
    | "lab_report_attached"
    | "grade_recorded"
    | "batch_completed";
  ts: number;
  actor: string;
  payload: Record<string, unknown>;
};
```

## Process profile

A profile must be versioned and explicit about its source. For the hackathon, use an **illustrative demo profile** and label it as such. For field use, a qualified local practitioner and controlled trial must validate the profile for the dryer and product.

```ts
export type ProcessProfile = {
  id: string;
  name: string;
  version: string;
  sourceNote: string;
  status: "demo_only" | "validated";
  bands: {
    lowMaxC: number;
    mainMinC: number;
    mainMaxC: number;
    finishMaxC: number;
  };
};
```

Do not call an illustrative profile “the Nepal standard.”

## Data integrity rules

- Reject invalid temperature and humidity payloads.
- Treat `RH: null` as unavailable, not 0% RH.
- Reject duplicate sequence numbers for the same device/batch, or mark them as duplicates.
- Track missing sequence ranges and timestamp gaps.
- Use server timestamps for receipt time.
- Keep `LIVE`, `SIMULATION`, `MANUAL_ENTRY` and `LAB_RESULT` as distinct data origins.
- Do not merge simulated and live readings without preserving the source label.
- JSON file writes must be serialized/locked for the local demo.
- Device authentication key must be checked by the API; do not expose it in browser code.

---

# 10. Process logic and calculations

## Temperature exposure

For each consecutive pair of valid readings, compute elapsed time. Attribute that interval to the previous reading's band only when the gap is within the selected maximum interval. Track long gaps separately; never count missing time as compliant process time.

Outputs:

- minutes in each configured band;
- total time above configured upper limit;
- maximum and minimum observed temperature;
- longest data gap;
- total valid monitored time;
- monitoring coverage percentage.

`coverage = valid_monitored_duration / expected_batch_duration * 100`

For the MVP, clearly define the expected duration and sampling policy. If duration is unknown, show valid-reading count and gap time rather than inventing a coverage percentage.

## Weight

`weight_remaining_percent = current_weight / initial_weight * 100`

This is a measured mass ratio when both weights are entered on the same basis and for the same batch/sample.

## Moisture estimate

Use the mass-balance formula only when the anchor and repeated weights refer to the same representative sample or a carefully defined batch measurement. Show:

- anchor value and unit;
- meter method/device and date if known;
- sample ID/location;
- later weights and timestamps;
- formula and assumptions;
- an `ESTIMATED` label.

If the anchor is not representative or the current mass is for a different sample, do not calculate a misleading point estimate. Show “not enough comparable measurements.”

## Alert rules

Use a few readable, transparent rules rather than an opaque prediction system:

1. Repeated valid readings over the configured upper profile limit.
2. Repeated readings below the configured profile when the batch is active.
3. Stale device telemetry beyond a configured timeout.
4. Primary sensor unavailable or invalid.
5. Large discontinuity / implausible temperature jump.
6. Missing moisture measurement before batch completion.
7. Weight entry inconsistent with sample history.

Every alert should show its evidence and the rule/profile version that triggered it.

---

# 11. Validation plan: what makes this real

A working prototype is not a validated process. A field pilot must compare Alaichi's record against independent reference measurements and real product outcomes.

## Sensor validation

- Compare the installed probe against a suitable calibrated reference thermometer at the same location.
- Check readings at multiple representative points in the dryer.
- Document probe position and response lag.
- Test sensor disconnection, power loss, Wi-Fi loss, serial fallback and reconnection.
- Measure uptime and data gaps over a full batch.

## Product validation

For every pilot batch, record a representative product sample and compare the process data with:

- final moisture content measured using an agreed reference method;
- volatile oil content using an appropriate laboratory method;
- percentage of charred, cracked, shrivelled or visibly defective capsules;
- colour and sensory assessment using a consistent protocol;
- foreign and extraneous matter;
- PAH/biphenyl, pesticide residue, mycotoxin or microbiological tests where a buyer or destination-market rule requires them.

Do not claim that the software “reduced contamination” unless independent laboratory results demonstrate it.

## Pilot design

Start with one cooperative or processor and 3–5 dryers for one season if feasible. Compare current practice with monitored/standardized practice, while recording dryer design, batch load, fuel, operator, weather, process profile and final test outcomes.

## Success measures

| Dimension | Metric |
|---|---|
| Process | Minutes outside locally validated process profile per batch |
| Reliability | Valid-reading coverage and longest gap per batch |
| Measurement | Difference between device and calibrated reference thermometer |
| Endpoint | Agreement between estimate and independent moisture measurement |
| Quality | Final moisture distribution, volatile oil, defects, lab findings where relevant |
| Yield | Dried product recovered per 100 kg fresh input; over-drying loss |
| Energy | Fuelwood used per kg of saleable dried product |
| Commercial | Rejection rate, buyer acceptance, willingness to pay, quality-linked premium |
| Adoption | Percentage of batches logged and percentage of operators completing the workflow |

Set numeric success thresholds only after baseline measurement and agreement with a technical partner. Do not invent accuracy claims for a hackathon slide.

## Kill / redesign criteria

- Operators do not use the device because it adds too much work.
- Probe placement gives readings that do not correlate with the product bed.
- Sensors fail or foul in the actual dryer environment.
- The kit cannot be installed or maintained affordably.
- Process records do not correlate with moisture or quality outcomes.
- Buyers do not value the records or will not pay for the service.
- The core quality bottleneck is dryer design/combustion rather than monitoring alone.

---

# 12. Business and deployment model

## Best first users

Do not assume individual smallholder farmers will be the first paying customers. The earlier project plan correctly identified cooperatives, dryer operators, programmes that fund improved dryers, and traders/exporters who bear batch-quality risk as more realistic initial users to validate.

## Potential delivery model

- a one-time or seasonal rental of a monitoring kit;
- shared kit operated by a cooperative or local dryer technician;
- a per-batch digital record / buyer passport service;
- optional maintenance and calibration support;
- future integration with grading, storage and lab partners.

Do not set a price until you calculate actual hardware, installation, repair, travel and support costs and interview the likely payer.

## Why the system must work offline

The core drying location may have unreliable internet. Local alarms, time-series buffering and batch capture must work without cloud access. Sync can happen when connectivity returns. Do not make safe operation dependent on an external model or cloud API.

---

# 13. Demo story for the hackathon

A two-minute demonstration should tell one coherent story:

1. “Nepal grows a high-value large black cardamom crop, but export value depends on consistent curing and evidence.”
2. Start a batch and show its unique ID and origin / dryer record.
3. Show a real temperature sensor reading or explicitly labelled simulation.
4. Trigger a controlled demo alert by changing the simulated input, and show the reason and exact readings.
5. Show the Process Copilot recommending a human inspection, then record the operator's response.
6. Enter a weight and a moisture-meter anchor. Explain what is measured versus estimated.
7. Show data coverage and any monitoring gaps.
8. Complete the batch and open the batch passport.
9. Point to the evidence checklist: process log, moisture measurement, lab report and buyer specification review. Any missing item remains “not verified.”
10. Close: “Alaichi doesn't pretend to certify a batch. It helps produce a more consistent process and creates the evidence needed for real quality assurance.”

---

# 14. The final architecture in one view

```text
FARM / COOPERATIVE / IMPROVED BHATTI
  |
  |  Batch ID, origin, harvest/input weight, operator observations
  v
SENSOR & INSTRUMENTATION LAYER
  |-- DS18B20: local process temperature
  |-- DHT22: protected sampling-point RH + secondary temperature
  |-- Future: multi-point temperature, exhaust humidity, airflow, load cell
  |-- Manual: handheld moisture meter, scale, visual grade
  v
ESP32-S3 EDGE FIRMWARE
  |-- read + validate
  |-- local alerts / status indicators
  |-- monotonic sequence + device identity
  |-- offline buffer / retry
  |-- HTTP or serial transmission
  v
NEXT.JS API + LOCAL DATA STORE
  |-- reading ingestion / validation / deduplication
  |-- batch lifecycle + event log
  |-- weights + moisture anchors + lab evidence
  |-- device health + data coverage
  |-- process metrics + versioned profile
  v
AL AICHI PROCESS INTELLIGENCE
  |-- deterministic alert rules
  |-- batch-state assessment
  |-- evidence completeness checks
  |-- operator recommendations with evidence
  |-- future LLM copilot (bounded, read-only + recommendation tools)
  v
OPERATOR / COOPERATIVE DASHBOARD
  |-- overview
  |-- active batch workspace
  |-- batch history
  |-- device health
  |-- quality evidence
  |-- printable batch passport / QR
  v
COLLECTOR / PROCESSOR / EXPORTER
  |-- lot merge/split lineage
  |-- lab reports and buyer specification
  |-- packaging and custody events
  |-- buyer-authorized record
```

**Safety boundary:** The future physical control system sits beside the edge controller, not inside the LLM. It must have independent engineered interlocks and manual override. The current prototype remains monitoring + advisory + simulated control only.

---

# 15. Final recommendation: what Alaichi should become

Build **Alaichi Smart Curing & Batch Assurance**, not an AI kiln that claims to run itself.

The distinctive value is the combination of:

1. affordable retrofit monitoring for existing improved dryers;
2. dryer-specific, versioned process profiles;
3. transparent process deviation alerts and operator guidance;
4. moisture and weight evidence with uncertainty clearly shown;
5. batch-level traceability and custody history;
6. lab evidence and buyer-specification tracking;
7. an offline-first design that can be shared by cooperatives.

The most important future investment is not a larger AI model. It is building a dataset linking **dryer conditions → moisture endpoint → lab quality → buyer acceptance and price**. Once real labelled data exists, Alaichi can develop reliable process recommendations and perhaps dryer-specific predictive models. Until then, deterministic rules and trustworthy records are more valuable than fake intelligence.

---

# 16. Research references

The following sources inform this analysis. Some are older sector strategy documents; treat them as historical baseline material, not current law.

1. **FAO / UN ESCAP (2025), “Nepal: Large cardamom,” Market Intelligence Series.** Global trade position, India's share of exports, export concentration and diversification context.  
   https://repository.unescap.org/items/0a681a1a-0dfc-43d1-add9-da70ca6e1b7e

2. **Government of Nepal / International Trade Centre (2017–2021), “Nepal National Sector Export Strategy — Large Cardamom.”** Traditional and improved bhatti context, quality standardization, moisture measurement gaps, PAH/biphenyl risk, traceability and export documentation.  
   https://www.tepc.gov.np/tepc_pub/NepalNationalExportStrategyLarge_Cardamom.pdf

3. **Government of Nepal / Swiss Agency for Development and Cooperation / CEAPRED / Swisscontact (June 2025), “Sectoral Transformation Study of the Agricultural Sector.”** Large-cardamom value chain, post-harvest handling, improved dryer outcomes, production/export concentration and challenges.  
   https://beamexchange.org/documents/6056/2360_Sectoral_Transformation_Study_Report.pdf

4. **Government of Nepal, “Mandatory Food and Feed Standards,” compiled 2082, Section 08: Spices and Condiments, Cardamom Amomum pods.** Nepal's current compiled cardamom-pod specification as shown in the source.  
   https://www.spsenquiry.gov.np/rules/Mandatory-Food-and-Feed-Standards-compiled-2082-1777275726.pdf

5. **Kattel et al. (2020), “Factors influencing the adoption of major post-harvest handling practices of large cardamom in Nepal,” Cogent Food & Agriculture.** Curing is described as a crucial quality step; discusses temperature, moisture and adoption of improved practices.  
   https://doi.org/10.1080/23311932.2020.1796201

6. **Kattel et al. (2020), “Factors affecting adoption of improved method in large cardamom curing and drying and its impact on household income in the Eastern Himalayan road-corridor of Nepal,” Technology in Society.** Discusses traditional bhatti characteristics, fuel use and quality issues.  
   https://doi.org/10.1016/j.techsoc.2020.101384

7. **European Union, Commission Regulation (EU) 2023/915, consolidated text.** Current consolidated contaminant rules; the cited dried-spice PAH entry expressly excludes cardamom. Verify current destination-market requirements before export.  
   https://eur-lex.europa.eu/eli/reg/2023/915/2025-10-08/eng

---

## One-line pitch

**“Alaichi helps Nepalese large-cardamom producers cure more consistently and gives cooperatives and exporters a traceable, evidence-backed record of every batch—from the dryer to the buyer.”**
