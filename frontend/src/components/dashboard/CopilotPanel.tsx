"use client";

import { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Info,
  ListChecks,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import type {
  AcknowledgeRecommendationInput,
  Recommendation,
} from "@/lib/contracts/index";
import { cn } from "@/lib/utils";

interface CopilotPanelProps {
  recommendations: Recommendation[];
  onRunCheck: () => Promise<void>;
  onAcknowledge: (
    recId: string,
    input: AcknowledgeRecommendationInput,
  ) => Promise<void>;
  running?: boolean;
  lastCheckedAt?: number | null;
  mocked?: boolean;
  isSim?: boolean;
}

const SEVERITY_ORDER = { critical: 0, warning: 1, info: 2 } as const;
const QUICK_NOTES = ["Checked probe", "Adjusted damper", "No action needed"];

function formatRelativeTime(ts: number | null | undefined): string {
  if (!ts) return "never";
  const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (diffSec < 10) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.round(diffSec / 60);
  if (mins < 60) return `${mins} min ago`;
  return `${Math.round(mins / 60)}h ago`;
}

export function CopilotPanel({
  recommendations,
  onRunCheck,
  onAcknowledge,
  running = false,
  lastCheckedAt,
  mocked = false,
  isSim = false,
}: CopilotPanelProps) {
  const { user } = useAuth();
  const operatorName = user?.fullName || "Operator";

  const [ackTargetId, setAckTargetId] = useState<string | null>(null);
  const [ackStatus, setAckStatus] = useState<"acknowledged" | "dismissed">(
    "acknowledged",
  );
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const sorted = [...recommendations].sort((a, b) => {
    const statusScore = (r: Recommendation) => (r.status === "open" ? 0 : 1);
    const diff = statusScore(a) - statusScore(b);
    if (diff !== 0) return diff;
    return SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
  });

  const openCount = recommendations.filter((r) => r.status === "open").length;
  const showMockBadge = mocked && process.env.NODE_ENV !== "production";

  async function handleAckSubmit(recId: string) {
    setSubmitting(true);
    try {
      await onAcknowledge(recId, {
        actor: operatorName,
        status: ackStatus,
        actionNote: note.trim() || `${ackStatus} by ${operatorName}`,
      });
      setAckTargetId(null);
      setNote("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <ListChecks className="size-4 text-muted-foreground" />
          <span className="text-sm font-medium">Process checks</span>
          {showMockBadge && (
            <Badge variant="warn">Local fallback</Badge>
          )}
          {isSim && <Badge variant="warn">SIM</Badge>}
          {openCount > 0 && (
            <Badge variant="danger" className="tabular-nums">
              {openCount} open
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {lastCheckedAt && (
            <span className="text-xs text-muted-foreground tabular-nums">
              Checked {formatRelativeTime(lastCheckedAt)}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void onRunCheck()}
            disabled={running}
          >
            <RefreshCw
              className={cn("size-3.5", running && "animate-spin")}
            />
            {running ? "Checking..." : "Run check"}
          </Button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg border border-status-ok-border bg-status-ok-soft px-3 py-2.5 text-sm text-status-ok-foreground">
          <CheckCircle2 className="size-4 shrink-0 text-status-ok" />
          <span>
            All clear
            {lastCheckedAt ? ` · checked ${formatRelativeTime(lastCheckedAt)}` : ""}
          </span>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sorted.map((rec) => {
            const isOpen = rec.status === "open";

            if (!isOpen) {
              return (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <CheckCircle2 className="size-3.5 shrink-0 text-status-ok" />
                    <span className="truncate font-medium text-foreground">
                      {rec.title}
                    </span>
                  </div>
                  <Badge variant="neutral" className="shrink-0">
                    {rec.status === "acknowledged" ? "Acknowledged" : "Dismissed"}
                  </Badge>
                </div>
              );
            }

            const borderStyle =
              rec.severity === "critical"
                ? "border-l-[3px] border-l-status-danger bg-status-danger-soft/60"
                : rec.severity === "warning"
                  ? "border-l-[3px] border-l-status-warn bg-status-warn-soft/60"
                  : "border-l-[3px] border-l-status-info bg-status-info-soft/60";

            const SeverityIcon =
              rec.severity === "critical"
                ? AlertOctagon
                : rec.severity === "warning"
                  ? AlertTriangle
                  : Info;

            const iconColor =
              rec.severity === "critical"
                ? "text-status-danger"
                : rec.severity === "warning"
                  ? "text-status-warn"
                  : "text-status-info";

            const badgeVariant =
              rec.severity === "critical"
                ? "danger"
                : rec.severity === "warning"
                  ? "warn"
                  : "info";

            const severityLabel =
              rec.severity === "critical"
                ? "Critical"
                : rec.severity === "warning"
                  ? "Warning"
                  : "Info";

            return (
              <div
                key={rec.id}
                className={cn("rounded-lg border p-3 text-sm", borderStyle)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <SeverityIcon
                      className={cn("mt-0.5 size-4 shrink-0", iconColor)}
                    />
                    <span className="font-medium text-foreground">
                      {rec.title}
                    </span>
                  </div>
                  <Badge variant={badgeVariant} className="shrink-0">
                    {severityLabel}
                  </Badge>
                </div>

                <p className="mt-1.5 text-sm text-foreground/90">
                  {rec.observation}
                </p>

                {rec.evidence.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {rec.evidence.map((ev) => (
                      <Badge key={`${ev.label}-${ev.value}`} variant="outline">
                        <span className="font-normal text-muted-foreground">
                          {ev.label}:
                        </span>
                        <span className="font-semibold tabular-nums">
                          {ev.value}
                        </span>
                      </Badge>
                    ))}
                  </div>
                )}

                <p className="mt-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Suggested check:</span>{" "}
                  {rec.suggestedOperatorCheck}
                </p>

                <Collapsible className="mt-2">
                  <CollapsibleTrigger className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
                    <ChevronDown className="size-3.5" />
                    Details
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-1.5 flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span>Rule: {rec.ruleId}</span>
                    <span>·</span>
                    <span>Confidence: {rec.confidence}</span>
                    <span>·</span>
                    <span>Profile: {rec.profileVersion}</span>
                  </CollapsibleContent>
                </Collapsible>

                {ackTargetId === rec.id ? (
                  <div className="mt-3 space-y-2.5 rounded-lg border bg-card p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        Recording as <span className="font-medium text-foreground">{operatorName}</span>
                      </span>
                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          size="xs"
                          variant={ackStatus === "acknowledged" ? "default" : "outline"}
                          onClick={() => setAckStatus("acknowledged")}
                        >
                          Acknowledge
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant={ackStatus === "dismissed" ? "default" : "outline"}
                          onClick={() => setAckStatus("dismissed")}
                        >
                          Dismiss
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_NOTES.map((quick) => (
                        <button
                          key={quick}
                          type="button"
                          onClick={() => setNote(quick)}
                          className="rounded-full border bg-muted/50 px-2.5 py-1 text-xs text-foreground hover:bg-muted"
                        >
                          {quick}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor={`ack-note-${rec.id}`} className="text-xs">
                        Operator note (optional)
                      </Label>
                      <Textarea
                        id={`ack-note-${rec.id}`}
                        rows={2}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="What did you inspect or adjust?"
                      />
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-10 sm:h-8"
                        onClick={() => setAckTargetId(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="h-10 w-full sm:h-8 sm:w-auto"
                        disabled={submitting}
                        onClick={() => void handleAckSubmit(rec.id)}
                      >
                        {submitting ? "Saving..." : "Confirm"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAckStatus("acknowledged");
                        setAckTargetId(rec.id);
                      }}
                    >
                      Acknowledge
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setAckStatus("dismissed");
                        setAckTargetId(rec.id);
                      }}
                    >
                      Dismiss
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
