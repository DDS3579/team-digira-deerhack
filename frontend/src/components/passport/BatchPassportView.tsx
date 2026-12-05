import { Badge } from "@/components/ui/badge";
import type { BatchPassport } from "@/lib/contracts/index";

interface BatchPassportViewProps {
  passport: BatchPassport;
}

function fmtDate(ts: number | null): string {
  if (ts === null) return "Not recorded";
  return new Date(ts).toLocaleString();
}

export function BatchPassportView({ passport }: BatchPassportViewProps) {
  const { metrics, profile, lineage } = passport;
  const { durations, coverage } = metrics;

  return (
    <article className="mx-auto max-w-4xl space-y-6 rounded-xl border bg-card p-6 text-card-foreground shadow-sm print:max-w-none print:rounded-none print:border-border print:bg-white print:p-4 print:text-black print:shadow-none">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Alaichi Batch Evidence &amp; Traceability Passport
          </p>
          <h1 className="text-2xl font-bold font-mono text-slate-900">
            {passport.batchId}
          </h1>
          <p className="text-xs text-slate-600">
            Passport URL: <span className="font-mono">{passport.passportUrl}</span>
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5 text-right">
          <div className="flex flex-wrap justify-end gap-1.5">
            <Badge variant="outline" className="font-semibold uppercase">
              {passport.source === "live" ? "LIVE" : "SIMULATION"}
            </Badge>
            <Badge variant="outline" className="uppercase">
              {passport.status}
            </Badge>
            <Badge variant={profile.status === "demo_only" ? "warn" : "ok"}>
              {profile.status === "demo_only" ? "DEMO PROFILE" : "VALIDATED PROFILE"}
            </Badge>
          </div>
          <p className="text-[11px] text-slate-500">
            Generated: {fmtDate(passport.generatedAt)}
          </p>
        </div>
      </header>

      {/* Provenance & Profile */}
      <section className="grid gap-4 sm:grid-cols-2 break-inside-avoid">
        <div className="rounded-lg border border-slate-200 p-3.5 space-y-1.5 text-xs">
          <h2 className="font-semibold text-slate-900 uppercase tracking-wide text-[11px]">
            Batch &amp; Origin Metadata
          </h2>
          <p><strong>Created:</strong> {fmtDate(passport.createdAt)}</p>
          <p><strong>Started:</strong> {fmtDate(passport.startedAt)}</p>
          <p><strong>Completed:</strong> {fmtDate(passport.completedAt)}</p>
          <p><strong>Origin District:</strong> {passport.originDistrict ?? "Not recorded"}</p>
          <p><strong>Cooperative / Producer:</strong> {passport.cooperativeName ?? passport.producerRef ?? "Not recorded"}</p>
          <p><strong>Dryer ID:</strong> {passport.dryerId ?? "Not recorded"}</p>
          <p><strong>Device ID(s):</strong> {passport.deviceIds.length > 0 ? passport.deviceIds.join(", ") : "None recorded"}</p>
        </div>

        <div className="rounded-lg border border-slate-200 p-3.5 space-y-1.5 text-xs">
          <h2 className="font-semibold text-slate-900 uppercase tracking-wide text-[11px]">
            Assigned Process Profile
          </h2>
          <p><strong>Profile:</strong> {profile.name} ({profile.id})</p>
          <p><strong>Version:</strong> {profile.version} ({profile.status})</p>
          <p>
            <strong>Configured Bands:</strong> Main {profile.bands.mainMinC}–{profile.bands.mainMaxC}°C · Finish &le;{profile.bands.finishMaxC}°C
          </p>
          <p className="text-slate-600">{profile.sourceNote}</p>
        </div>
      </section>

      {/* Evidence Statuses & Missing Warnings */}
      <section className="rounded-lg border border-slate-200 p-3.5 space-y-2.5 break-inside-avoid">
        <h2 className="font-semibold text-slate-900 uppercase tracking-wide text-[11px]">
          Evidence Status Checklist (Non-Certifying)
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {passport.evidenceStatuses.map((status) => (
            <Badge key={status} variant="outline" className="font-mono text-[10px]">
              {status}
            </Badge>
          ))}
        </div>
        {passport.missingEvidenceWarnings.length > 0 && (
          <ul className="list-disc pl-4 text-xs text-amber-900 space-y-0.5">
            {passport.missingEvidenceWarnings.map((warn, idx) => (
              <li key={idx}>{warn}</li>
            ))}
          </ul>
        )}
      </section>

      {/* Process Temperature Summary */}
      <section className="rounded-lg border border-slate-200 p-3.5 space-y-2 break-inside-avoid">
        <h2 className="font-semibold text-slate-900 uppercase tracking-wide text-[11px]">
          Process Telemetry Summary (DS18B20 Probe Location)
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
          <div>
            <p className="text-slate-500">Valid Readings</p>
            <p className="font-semibold">{coverage.validReadingCount}</p>
          </div>
          <div>
            <p className="text-slate-500">Monitored Time</p>
            <p className="font-semibold">{durations.monitoredMinutes.toFixed(1)} min</p>
          </div>
          <div>
            <p className="text-slate-500">Excluded Gaps</p>
            <p className="font-semibold">
              {durations.gapMinutes.toFixed(1)} min (max {durations.longestGapMinutes.toFixed(1)} min)
            </p>
          </div>
          <div>
            <p className="text-slate-500">Min / Max Temp</p>
            <p className="font-semibold">
              {durations.minTempC !== null ? `${durations.minTempC.toFixed(1)}°C` : "—"} /{" "}
              {durations.maxTempC !== null ? `${durations.maxTempC.toFixed(1)}°C` : "—"}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 border-t border-slate-100 pt-2 text-xs">
          <p><strong>Low (&lt;{profile.bands.lowMaxC}°C):</strong> {durations.lowMinutes.toFixed(1)} min</p>
          <p><strong>Main ({profile.bands.mainMinC}–{profile.bands.mainMaxC}°C):</strong> {durations.mainMinutes.toFixed(1)} min</p>
          <p><strong>Finish (&le;{profile.bands.finishMaxC}°C):</strong> {durations.finishMinutes.toFixed(1)} min</p>
          <p><strong>Over (&gt;{profile.bands.finishMaxC}°C):</strong> {durations.overMinutes.toFixed(1)} min</p>
        </div>
        {coverage.coveragePercent !== null && (
          <p className="text-xs text-slate-600">
            <strong>Configured Coverage:</strong> {coverage.coveragePercent.toFixed(1)}%
          </p>
        )}
      </section>

      {/* Weights & Moisture */}
      <section className="grid gap-4 sm:grid-cols-2 break-inside-avoid">
        <div className="rounded-lg border border-slate-200 p-3.5 space-y-2 text-xs">
          <h2 className="font-semibold text-slate-900 uppercase tracking-wide text-[11px]">
            Recorded Weights (MANUAL / SCALE)
          </h2>
          {passport.weights.length === 0 ? (
            <p className="text-slate-500">No weights recorded.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-1">Sample</th>
                  <th className="py-1">Grams</th>
                  <th className="py-1">Flags</th>
                </tr>
              </thead>
              <tbody>
                {passport.weights.map((w) => (
                  <tr key={w.id} className="border-b border-slate-100">
                    <td className="py-1 font-mono">{w.sampleId}</td>
                    <td className="py-1 font-mono">{w.grams.toFixed(1)} g</td>
                    <td className="py-1">
                      {w.source.toUpperCase()}
                      {w.demoInput ? " · DEMO INPUT" : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {metrics.weightRemainingPercent !== null && (
            <p className="font-medium">
              Measured Weight Remaining: {metrics.weightRemainingPercent.toFixed(1)}%
            </p>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 p-3.5 space-y-2 text-xs">
          <h2 className="font-semibold text-slate-900 uppercase tracking-wide text-[11px]">
            Moisture Evidence
          </h2>
          {passport.anchors.length === 0 ? (
            <p className="text-slate-500">No handheld moisture-meter anchor recorded.</p>
          ) : (
            passport.anchors.map((a) => (
              <div key={a.id} className="space-y-0.5">
                <p>
                  <strong>MEASURED Meter Anchor:</strong> {(a.moistureFraction * 100).toFixed(1)}% at{" "}
                  {a.grams.toFixed(1)} g (Sample {a.sampleId})
                </p>
                <p className="text-slate-500">
                  {a.meterLabel ?? "Handheld meter"} · {fmtDate(a.ts)}
                </p>
              </div>
            ))
          )}
          {metrics.moistureEstimate.kind === "anchored" ? (
            <p className="rounded bg-slate-50 p-2 text-slate-700">
              <strong>ESTIMATED (Mass-Balance):</strong>{" "}
              {metrics.moistureEstimate.currentMoistureFraction !== null
                ? `${(metrics.moistureEstimate.currentMoistureFraction * 100).toFixed(1)}%`
                : "Unavailable"}{" "}
              (Dry mass {metrics.moistureEstimate.dryMassGrams.toFixed(1)} g; 11% target{" "}
              {metrics.moistureEstimate.targetWeightAt11PercentGrams.toFixed(1)} g)
            </p>
          ) : metrics.moistureEstimate.kind === "estimated_range" ? (
            <p className="rounded bg-slate-50 p-2 text-slate-700">
              <strong>{metrics.moistureEstimate.label}:</strong>{" "}
              {metrics.moistureEstimate.estimatedMoistureMinFraction !== null &&
              metrics.moistureEstimate.estimatedMoistureMaxFraction !== null
                ? `${(metrics.moistureEstimate.estimatedMoistureMinFraction * 100).toFixed(0)}–${(metrics.moistureEstimate.estimatedMoistureMaxFraction * 100).toFixed(0)}% (assumed 75–85% start)`
                : "Not enough comparable weights"}
            </p>
          ) : (
            <p className="text-slate-600">{metrics.moistureEstimate.reason}</p>
          )}
        </div>
      </section>

      {/* Inspections, Lab Evidence & Lineage */}
      <section className="grid gap-4 sm:grid-cols-2 break-inside-avoid">
        <div className="rounded-lg border border-slate-200 p-3.5 space-y-1.5 text-xs">
          <h2 className="font-semibold text-slate-900 uppercase tracking-wide text-[11px]">
            Inspections &amp; Lab Evidence
          </h2>
          {passport.inspections.length === 0 && passport.labEvidence.length === 0 ? (
            <p className="text-slate-500">No manual inspections or lab reports attached.</p>
          ) : (
            <>
              {passport.inspections.map((ins) => (
                <p key={ins.id}>
                  <strong>[MANUAL ENTRY]</strong> Sample {ins.sampleId}: {ins.observations.join(", ")}
                </p>
              ))}
              {passport.labEvidence.map((lab) => (
                <p key={lab.id}>
                  <strong>[LAB RESULT]</strong> {lab.labName} ({lab.reportReference}):{" "}
                  {lab.tests.map((t) => `${t.name} ${t.value ?? ""} ${t.unit ?? ""}`).join("; ")}
                </p>
              ))}
            </>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 p-3.5 space-y-1.5 text-xs">
          <h2 className="font-semibold text-slate-900 uppercase tracking-wide text-[11px]">
            Lot Lineage
          </h2>
          <p>
            <strong>Parent Batch IDs:</strong>{" "}
            {lineage.parentBatchIds.length > 0 ? lineage.parentBatchIds.join(", ") : "Not recorded"}
          </p>
          <p>
            <strong>Child Batch IDs:</strong>{" "}
            {lineage.childBatchIds.length > 0 ? lineage.childBatchIds.join(", ") : "Not recorded"}
          </p>
        </div>
      </section>

      {/* Disclaimer Footer */}
      <footer className="space-y-1 border-t pt-3 text-xs font-medium text-muted-foreground">
        <p>{passport.disclaimer}</p>
        <p>Decision-support prototype. Not a certified kiln controller.</p>
      </footer>
    </article>
  );
}
