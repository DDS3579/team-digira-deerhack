"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  AcknowledgeRecommendationInput,
  Recommendation,
  RecommendationSeverity,
} from "@/lib/contracts/index";
import { cn } from "@/lib/utils";

interface CopilotPanelProps {
  recommendations: Recommendation[];
  onRunCopilot?: () => Promise<void>;
  onAcknowledge: (recId: string, input: AcknowledgeRecommendationInput) => Promise<void>;
  running?: boolean;
  mocked?: boolean;
}

const SEVERITY_ORDER: Record<RecommendationSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

const SEVERITY_STYLES: Record<RecommendationSeverity, string> = {
  critical: "border-red-300 bg-red-50/70",
  warning: "border-amber-300 bg-amber-50/70",
  info: "border-sky-200 bg-sky-50/50",
};

function SeverityIcon({ severity }: { severity: RecommendationSeverity }) {
  if (severity === "critical") {
    return <ShieldAlert className="h-4 w-4 text-red-600 shrink-0" />;
  }
  if (severity === "warning") {
    return <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />;
  }
  return <Info className="h-4 w-4 text-sky-600 shrink-0" />;
}

export function CopilotPanel({
  recommendations,
  onRunCopilot,
  onAcknowledge,
  running = false,
  mocked = false,
}: CopilotPanelProps) {
  const [activeRecId, setActiveRecId] = useState<string | null>(null);
  const [actor, setActor] = useState("Operator");
  const [actionNote, setActionNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const sorted = [...recommendations].sort((a, b) => {
    if (a.status === "open" && b.status !== "open") return -1;
    if (a.status !== "open" && b.status === "open") return 1;
    return SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
  });

  async function handleConfirm(
    recId: string,
    status: "acknowledged" | "dismissed",
  ) {
    if (!actor.trim() || !actionNote.trim()) return;
    setSubmitting(true);
    try {
      await onAcknowledge(recId, {
        actor: actor.trim(),
        actionNote: actionNote.trim(),
        status,
      });
      setActiveRecId(null);
      setActionNote("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="bg-white">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-600" />
            <CardTitle className="text-base font-semibold text-slate-900">
              Process Copilot (Advisory)
            </CardTitle>
            {mocked && (
              <Badge variant="outline" className="border-amber-400 bg-amber-50 text-amber-900 text-[10px]">
                MOCK ADAPTER
              </Badge>
            )}
          </div>
          <CardDescription className="text-xs">
            Deterministic rule checks against the configured process profile. Human confirmation required.
          </CardDescription>
        </div>
        {onRunCopilot && (
          <Button variant="outline" size="sm" onClick={onRunCopilot} disabled={running}>
            {running ? "Checking…" : "Run Check"}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {sorted.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg border border-dashed p-4 text-xs text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>No open process recommendations for this batch.</span>
          </div>
        ) : (
          sorted.map((rec) => (
            <div
              key={rec.id}
              className={cn(
                "rounded-lg border p-3.5 space-y-2",
                rec.status === "open" ? SEVERITY_STYLES[rec.severity] : "border-slate-200 bg-slate-50/70 opacity-80",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SeverityIcon severity={rec.severity} />
                  <span className="text-sm font-semibold text-slate-900">{rec.title}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline" className="text-[10px] uppercase">
                    {rec.severity}
                  </Badge>
                  <Badge variant="secondary" className="text-[10px]">
                    {rec.confidence} conf.
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {rec.ruleId} · v{rec.profileVersion}
                  </Badge>
                  {rec.status !== "open" && (
                    <Badge className="bg-slate-700 text-white text-[10px] uppercase">
                      {rec.status}
                    </Badge>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-700">{rec.observation}</p>

              {rec.evidence.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {rec.evidence.map((ev, idx) => (
                    <span
                      key={`${rec.id}-ev-${idx}`}
                      className="rounded bg-white/80 px-2 py-0.5 text-[11px] border text-slate-700"
                    >
                      <strong>{ev.label}:</strong> {ev.value}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-xs text-slate-800">
                <span className="font-semibold">Suggested check: </span>
                {rec.suggestedOperatorCheck}
              </p>

              {rec.status === "open" && (
                <div className="pt-1">
                  {activeRecId === rec.id ? (
                    <div className="space-y-2 rounded-md border bg-white p-3">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                          <Label htmlFor={`actor-${rec.id}`} className="text-xs">
                            Operator Name / ID
                          </Label>
                          <Input
                            id={`actor-${rec.id}`}
                            value={actor}
                            onChange={(e) => setActor(e.target.value)}
                            className="h-8 text-xs mt-1"
                            placeholder="e.g. Ram / Shift-A"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`note-${rec.id}`} className="text-xs">
                            What was checked / action taken
                          </Label>
                          <Input
                            id={`note-${rec.id}`}
                            value={actionNote}
                            onChange={(e) => setActionNote(e.target.value)}
                            className="h-8 text-xs mt-1"
                            placeholder="e.g. Checked probe & airflow damper"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleConfirm(rec.id, "acknowledged")}
                          disabled={submitting || !actor.trim() || !actionNote.trim()}
                        >
                          Confirm Acknowledgement
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleConfirm(rec.id, "dismissed")}
                          disabled={submitting || !actor.trim() || !actionNote.trim()}
                        >
                          Dismiss with Note
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setActiveRecId(null)}
                          disabled={submitting}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveRecId(rec.id)}
                    >
                      Acknowledge &amp; Record Check
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
