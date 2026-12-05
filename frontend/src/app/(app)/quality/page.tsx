"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardCheck, FlaskConical, X } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/shared/PageHeader";
import { useAuth } from "@/hooks/use-auth";
import {
  fetchBatches,
  submitInspection,
  submitLabEvidence,
} from "@/lib/client/api";
import type { BatchSummary as LegacyBatchSummary } from "@/lib/contracts";
import type { InspectionRecord, LabEvidence } from "@/lib/contracts/index";

export default function QualityEvidencePage() {
  const { user } = useAuth();
  const defaultActor = user?.fullName || "Inspector";

  const [batches, setBatches] = useState<LegacyBatchSummary[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [inspections, setInspections] = useState<InspectionRecord[]>([]);
  const [labItems, setLabItems] = useState<LabEvidence[]>([]);
  const [mocked, setMocked] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Inspection form
  const [inspectorName, setInspectorName] = useState(defaultActor);
  const [aroma, setAroma] = useState("");
  const [smokeTaint, setSmokeTaint] = useState<
    "none" | "mild" | "strong" | "unknown"
  >("none");
  const [observationInput, setObservationInput] = useState("");
  const [observationTags, setObservationTags] = useState<string[]>([
    "Uniform dark brown pods",
    "Dry stem snap",
  ]);

  // Lab form
  const [labName, setLabName] = useState("Accredited Food Lab");
  const [testType, setTestType] = useState("Volatile Oil Content");
  const [resultSummary, setResultSummary] = useState("");
  const [passed, setPassed] = useState<"unknown" | "true" | "false">("true");

  const loadBatches = useCallback(async () => {
    try {
      const list = (await fetchBatches()) as unknown as LegacyBatchSummary[];
      setBatches(list);
      if (list.length > 0 && !selectedBatchId) {
        setSelectedBatchId(list[0].id);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load batches.",
      );
    }
  }, [selectedBatchId]);

  useEffect(() => {
    const t = setTimeout(() => void loadBatches(), 0);
    return () => clearTimeout(t);
  }, [loadBatches]);

  function addObservationTag() {
    const trimmed = observationInput.trim();
    if (!trimmed) return;
    if (!observationTags.includes(trimmed)) {
      setObservationTags((prev) => [...prev, trimmed]);
    }
    setObservationInput("");
  }

  async function handleInspectionSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBatchId) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const pending = observationInput.trim();
      const allObs = pending
        ? Array.from(new Set([...observationTags, pending]))
        : observationTags;

      const res = await submitInspection({
        batchId: selectedBatchId,
        actor: inspectorName.trim() || defaultActor,
        sampleId: "SAMPLE-1",
        observations: [
          ...(aroma.trim() ? [`Aroma: ${aroma.trim()}`] : []),
          `Smoke taint: ${smokeTaint}`,
          ...allObs,
        ],
      });
      setInspections((prev) => [res.data, ...prev]);
      setMocked(res.mocked);
      setStatusMsg(`Saved physical inspection for ${selectedBatchId}.`);
      setAroma("");
      setObservationInput("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to submit inspection.",
      );
    }
  }

  async function handleLabSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBatchId || !resultSummary.trim()) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await submitLabEvidence({
        batchId: selectedBatchId,
        labName: labName.trim() || "External Lab",
        reportReference: `REF-${Date.now().toString().slice(-6)}`,
        tests: [
          {
            name: testType.trim() || "Quality Test",
            resultLabel: `${resultSummary.trim()}${
              passed === "unknown" ? "" : passed === "true" ? " (Pass)" : " (Fail)"
            }`,
          },
        ],
      });
      setLabItems((prev) => [res.data, ...prev]);
      setMocked(res.mocked);
      setStatusMsg(`Saved lab evidence for ${selectedBatchId}.`);
      setResultSummary("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to submit lab evidence.",
      );
    }
  }

  const showMockBanner = mocked && process.env.NODE_ENV !== "production";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quality Evidence"
        description="Log physical inspections and accredited lab results. Process sensors never replace lab testing."
        actions={
          <div className="w-full sm:w-64">
            <Select
              value={selectedBatchId}
              onValueChange={(val) => {
                if (val) setSelectedBatchId(val);
              }}
            >
              <SelectTrigger className="h-10 font-mono text-xs sm:h-9">
                <SelectValue placeholder="Select target batch" />
              </SelectTrigger>
              <SelectContent>
                {batches.map((b) => (
                  <SelectItem
                    key={b.id}
                    value={b.id}
                    className="font-mono text-xs"
                  >
                    {b.id} ({b.source.toUpperCase()})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      />

      {showMockBanner && (
        <Alert variant="warning">
          <AlertTriangle className="size-4" />
          <AlertTitle>Local fallback active</AlertTitle>
          <AlertDescription>
            Records are stored in this browser session while backend evidence storage is offline.
          </AlertDescription>
        </Alert>
      )}

      {statusMsg && (
        <Alert variant="success">
          <CheckCircle2 className="size-4" />
          <AlertDescription>{statusMsg}</AlertDescription>
        </Alert>
      )}

      {errorMsg && (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" />
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      <Card className="rounded-xl border p-4 sm:p-5">
        <Tabs defaultValue="inspection" className="space-y-4">
          <TabsList>
            <TabsTrigger value="inspection">
              <ClipboardCheck className="size-3.5" />
              Physical inspection
            </TabsTrigger>
            <TabsTrigger value="lab">
              <FlaskConical className="size-3.5" />
              Lab evidence
            </TabsTrigger>
          </TabsList>

          <TabsContent value="inspection">
            <form onSubmit={handleInspectionSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="insp-name">Inspector name</Label>
                  <Input
                    id="insp-name"
                    value={inspectorName}
                    onChange={(e) => setInspectorName(e.target.value)}
                    className="h-10 md:h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Smoke taint</Label>
                  <Select
                    value={smokeTaint}
                    onValueChange={(val) =>
                      setSmokeTaint(
                        val as "none" | "mild" | "strong" | "unknown",
                      )
                    }
                  >
                    <SelectTrigger className="h-10 w-full md:h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None observed</SelectItem>
                      <SelectItem value="mild">Mild</SelectItem>
                      <SelectItem value="strong">Strong</SelectItem>
                      <SelectItem value="unknown">Unknown</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="insp-aroma">Aroma note</Label>
                <Input
                  id="insp-aroma"
                  value={aroma}
                  onChange={(e) => setAroma(e.target.value)}
                  placeholder="Clean spicy camphor aroma"
                  className="h-10 md:h-9"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="insp-obs">Observations</Label>
                <div className="flex flex-wrap gap-1.5">
                  {observationTags.map((tag) => (
                    <Badge key={tag} variant="outline" className="gap-1 pr-1">
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setObservationTags((prev) =>
                            prev.filter((t) => t !== tag),
                          )
                        }
                        className="rounded-full p-0.5 hover:bg-muted"
                        aria-label={`Remove ${tag}`}
                      >
                        <X className="size-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    id="insp-obs"
                    value={observationInput}
                    onChange={(e) => setObservationInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addObservationTag();
                      }
                    }}
                    placeholder="Type an observation and press Enter..."
                    className="h-10 md:h-9"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addObservationTag}
                  >
                    Add tag
                  </Button>
                </div>
              </div>

              <Button
                type="submit"
                className="h-10 w-full sm:w-auto md:h-9"
                disabled={!selectedBatchId}
              >
                Save physical inspection
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="lab">
            <form onSubmit={handleLabSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="lab-name">Laboratory name</Label>
                  <Input
                    id="lab-name"
                    value={labName}
                    onChange={(e) => setLabName(e.target.value)}
                    className="h-10 md:h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lab-type">Test type</Label>
                  <Input
                    id="lab-type"
                    value={testType}
                    onChange={(e) => setTestType(e.target.value)}
                    placeholder="Volatile oil, moisture, aflatoxin..."
                    className="h-10 md:h-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lab-result">Result summary</Label>
                <Textarea
                  id="lab-result"
                  rows={2}
                  value={resultSummary}
                  onChange={(e) => setResultSummary(e.target.value)}
                  placeholder="e.g. Volatile oil 2.4% v/w; below aflatoxin limit"
                  required
                />
              </div>

              <div className="space-y-1.5 sm:max-w-xs">
                <Label>Outcome</Label>
                <Select
                  value={passed}
                  onValueChange={(val) =>
                    setPassed(val as "unknown" | "true" | "false")
                  }
                >
                  <SelectTrigger className="h-10 w-full md:h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Pass</SelectItem>
                    <SelectItem value="false">Fail</SelectItem>
                    <SelectItem value="unknown">Informational / Pending</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="submit"
                className="h-10 w-full sm:w-auto md:h-9"
                disabled={!selectedBatchId}
              >
                Save lab evidence
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </Card>

      {(inspections.length > 0 || labItems.length > 0) && (
        <Card className="rounded-xl border p-4 sm:p-5">
          <CardHeader className="p-0 pb-3">
            <CardTitle className="text-base font-semibold">
              Session evidence log
            </CardTitle>
            <CardDescription className="text-xs">
              Submitted during this session.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 p-0">
            {inspections.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
              >
                <div>
                  <span className="font-mono font-medium">{item.batchId}</span> ·{" "}
                  Physical inspection by {item.actor} ({item.observations.join(", ")})
                </div>
                <Badge variant="ok">Inspection</Badge>
              </div>
            ))}
            {labItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
              >
                <div>
                  <span className="font-mono font-medium">{item.batchId}</span> ·{" "}
                  {item.labName}:{" "}
                  {item.tests
                    .map((t) => `${t.name} — ${t.resultLabel ?? t.value ?? ""}`)
                    .join("; ")}
                </div>
                <Badge variant="info">Lab</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
