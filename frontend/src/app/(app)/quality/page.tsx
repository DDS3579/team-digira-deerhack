"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchBatches, submitInspection, submitLabEvidence } from "@/lib/client/api";
import type { BatchSummary as LegacyBatchSummary } from "@/lib/contracts";
import type { InspectionRecord, LabEvidence } from "@/lib/contracts/index";

export default function QualityEvidencePage() {
  const [batches, setBatches] = useState<LegacyBatchSummary[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [mocked, setMocked] = useState(false);

  const [actor, setActor] = useState("Supervisor");
  const [sampleId, setSampleId] = useState("SAMPLE-1");
  const [observations, setObservations] = useState("");
  const [defects, setDefects] = useState("");
  const [extraneousPct, setExtraneousPct] = useState("");

  const [labName, setLabName] = useState("");
  const [reportRef, setReportRef] = useState("");
  const [testName, setTestName] = useState("Volatile Oil");
  const [testValue, setTestValue] = useState("");
  const [testUnit, setTestUnit] = useState("% v/w");

  const [savedInspections, setSavedInspections] = useState<InspectionRecord[]>([]);
  const [savedLabs, setSavedLabs] = useState<LabEvidence[]>([]);

  useEffect(() => {
    void fetchBatches()
      .then((list) => {
        const typed = list as unknown as LegacyBatchSummary[];
        setBatches(typed);
        if (typed[0]) setSelectedBatchId(typed[0].id);
      })
      .catch(() => {
        // Ignore if backend is offline.
      });
  }, []);

  async function handleInspectionSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBatchId || !observations.trim()) return;
    const res = await submitInspection({
      batchId: selectedBatchId,
      actor: actor.trim() || "Supervisor",
      sampleId: sampleId.trim() || "SAMPLE-1",
      observations: observations.split(",").map((s) => s.trim()).filter(Boolean),
      defectsObserved: defects ? defects.split(",").map((s) => s.trim()).filter(Boolean) : undefined,
      extraneousMatterPct: extraneousPct ? Number(extraneousPct) : undefined,
    });
    setMocked((prev) => prev || res.mocked);
    setSavedInspections((prev) => [res.data, ...prev]);
    setObservations("");
    setDefects("");
    setExtraneousPct("");
  }

  async function handleLabSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBatchId || !labName.trim() || !reportRef.trim()) return;
    const res = await submitLabEvidence({
      batchId: selectedBatchId,
      labName: labName.trim(),
      reportReference: reportRef.trim(),
      tests: [
        {
          name: testName.trim() || "Test",
          value: testValue.trim() || undefined,
          unit: testUnit.trim() || undefined,
        },
      ],
    });
    setMocked((prev) => prev || res.mocked);
    setSavedLabs((prev) => [res.data, ...prev]);
    setLabName("");
    setReportRef("");
    setTestValue("");
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-700" />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Quality Evidence</h1>
        </div>
        <p className="text-xs text-slate-500">
          Record manual physical inspections and external laboratory report metadata. Software does not certify food safety or export readiness.
        </p>
      </div>

      {mocked && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTitle className="text-xs font-semibold">MOCK ADAPTER ACTIVE</AlertTitle>
          <AlertDescription className="text-xs">
            P1 endpoints (<code>/api/inspection</code>, <code>/api/lab-evidence</code>) are not yet live on the backend; entries shown here are stored in local session state only.
          </AlertDescription>
        </Alert>
      )}

      <Card className="bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Target Batch</CardTitle>
        </CardHeader>
        <CardContent>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="h-9 w-full sm:max-w-xs rounded-md border border-input bg-background px-3 text-xs font-mono"
          >
            {batches.length === 0 && <option value="">No batches found</option>}
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.id} ({b.source})
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Manual Inspection */}
        <Card className="bg-white">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Physical Inspection</CardTitle>
              <Badge variant="outline" className="text-[10px]">MANUAL ENTRY</Badge>
            </div>
            <CardDescription className="text-xs">
              Record visual capsule checks, defects, and extraneous matter observations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInspectionSubmit} className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <Label htmlFor="insp-actor" className="text-xs">Inspector</Label>
                  <Input id="insp-actor" value={actor} onChange={(e) => setActor(e.target.value)} className="mt-1 h-8 text-xs" />
                </div>
                <div>
                  <Label htmlFor="insp-sample" className="text-xs">Sample ID</Label>
                  <Input id="insp-sample" value={sampleId} onChange={(e) => setSampleId(e.target.value)} className="mt-1 h-8 text-xs" />
                </div>
              </div>
              <div>
                <Label htmlFor="insp-obs" className="text-xs">Observations (comma-separated)</Label>
                <Input
                  id="insp-obs"
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  placeholder="e.g. Uniform dark brown, aromatic"
                  className="mt-1 h-8 text-xs"
                  required
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <Label htmlFor="insp-def" className="text-xs">Defects (optional)</Label>
                  <Input id="insp-def" value={defects} onChange={(e) => setDefects(e.target.value)} placeholder="e.g. 2% cracked" className="mt-1 h-8 text-xs" />
                </div>
                <div>
                  <Label htmlFor="insp-ext" className="text-xs">Extraneous Matter % (optional)</Label>
                  <Input id="insp-ext" type="number" step="0.1" min="0" max="100" value={extraneousPct} onChange={(e) => setExtraneousPct(e.target.value)} className="mt-1 h-8 text-xs" />
                </div>
              </div>
              <Button type="submit" size="sm" disabled={!selectedBatchId}>
                Record Inspection
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Lab Evidence */}
        <Card className="bg-white">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Laboratory Evidence</CardTitle>
              <Badge variant="outline" className="border-sky-300 bg-sky-50 text-sky-900 text-[10px]">
                LAB RESULT
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Attach external accredited lab report references (volatile oil, PAH, aflatoxin, moisture).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLabSubmit} className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <Label htmlFor="lab-name" className="text-xs">Laboratory Name</Label>
                  <Input id="lab-name" value={labName} onChange={(e) => setLabName(e.target.value)} placeholder="e.g. DFTQC Lab" className="mt-1 h-8 text-xs" required />
                </div>
                <div>
                  <Label htmlFor="lab-ref" className="text-xs">Report Reference</Label>
                  <Input id="lab-ref" value={reportRef} onChange={(e) => setReportRef(e.target.value)} placeholder="e.g. RPT-2026-041" className="mt-1 h-8 text-xs" required />
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div>
                  <Label htmlFor="lab-test" className="text-xs">Test Name</Label>
                  <Input id="lab-test" value={testName} onChange={(e) => setTestName(e.target.value)} className="mt-1 h-8 text-xs" />
                </div>
                <div>
                  <Label htmlFor="lab-val" className="text-xs">Value</Label>
                  <Input id="lab-val" value={testValue} onChange={(e) => setTestValue(e.target.value)} placeholder="e.g. 2.1" className="mt-1 h-8 text-xs" />
                </div>
                <div>
                  <Label htmlFor="lab-unit" className="text-xs">Unit</Label>
                  <Input id="lab-unit" value={testUnit} onChange={(e) => setTestUnit(e.target.value)} className="mt-1 h-8 text-xs" />
                </div>
              </div>
              <Button type="submit" size="sm" variant="secondary" disabled={!selectedBatchId}>
                Attach Lab Metadata
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {(savedInspections.length > 0 || savedLabs.length > 0) && (
        <Card className="bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Session Evidence Log</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {savedInspections.map((ins) => (
              <div key={ins.id} className="rounded border p-2.5">
                <Badge variant="outline" className="mr-2 text-[10px]">MANUAL ENTRY</Badge>
                <span className="font-mono font-semibold">{ins.batchId}</span> · {ins.observations.join(", ")}
              </div>
            ))}
            {savedLabs.map((lab) => (
              <div key={lab.id} className="rounded border p-2.5">
                <Badge variant="outline" className="mr-2 border-sky-300 bg-sky-50 text-sky-900 text-[10px]">LAB RESULT</Badge>
                <span className="font-mono font-semibold">{lab.batchId}</span> · {lab.labName} ({lab.reportReference})
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
