"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  MessageSquare,
  Play,
  Scale,
  Send,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import type { BatchEvent, BatchEventType } from "@/lib/contracts/index";
import { cn } from "@/lib/utils";

interface ActivityTimelineProps {
  events: readonly BatchEvent[];
  onAddNote?: (input: { actor: string; message: string }) => Promise<void>;
}

const EVENT_META: Record<
  BatchEventType,
  { label: string; dotClass: string; icon: typeof Play }
> = {
  batch_created: {
    label: "Batch created",
    dotClass: "bg-status-neutral",
    icon: Play,
  },
  batch_started: {
    label: "Batch started",
    dotClass: "bg-status-neutral",
    icon: Play,
  },
  batch_completed: {
    label: "Batch completed",
    dotClass: "bg-status-ok",
    icon: CheckCircle2,
  },
  weight_recorded: {
    label: "Weight recorded",
    dotClass: "bg-status-warn",
    icon: Scale,
  },
  moisture_anchor_added: {
    label: "Moisture anchor added",
    dotClass: "bg-status-warn",
    icon: Scale,
  },
  operator_note: {
    label: "Operator note",
    dotClass: "bg-status-info",
    icon: MessageSquare,
  },
  alert_created: {
    label: "Alert created",
    dotClass: "bg-status-warn",
    icon: ClipboardList,
  },
  alert_acknowledged: {
    label: "Alert acknowledged",
    dotClass: "bg-status-ok",
    icon: CheckCircle2,
  },
  operator_action_recorded: {
    label: "Operator action",
    dotClass: "bg-status-info",
    icon: ClipboardList,
  },
  inspection_recorded: {
    label: "Physical inspection",
    dotClass: "bg-status-info",
    icon: ClipboardList,
  },
  lab_evidence_recorded: {
    label: "Lab evidence recorded",
    dotClass: "bg-status-info",
    icon: ClipboardList,
  },
  lot_split: {
    label: "Lot split",
    dotClass: "bg-status-neutral",
    icon: ClipboardList,
  },
  lot_merged: {
    label: "Lot merged",
    dotClass: "bg-status-neutral",
    icon: ClipboardList,
  },
  profile_assigned: {
    label: "Profile assigned",
    dotClass: "bg-status-neutral",
    icon: ClipboardList,
  },
};

function formatRelative(ts: number): string {
  const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.round(diffSec / 60);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function payloadChips(payload?: Record<string, unknown>): Array<{ k: string; v: string }> {
  if (!payload) return [];
  const chips: Array<{ k: string; v: string }> = [];
  if (typeof payload.grams === "number") {
    chips.push({ k: "Weight", v: `${payload.grams.toFixed(1)} g` });
  }
  if (typeof payload.sampleId === "string" && payload.sampleId) {
    chips.push({ k: "Sample", v: payload.sampleId });
  }
  if (typeof payload.moistureFraction === "number") {
    chips.push({
      k: "Moisture",
      v: `${(payload.moistureFraction * 100).toFixed(1)}%`,
    });
  }
  if (typeof payload.meterLabel === "string" && payload.meterLabel) {
    chips.push({ k: "Meter", v: payload.meterLabel });
  }
  if (typeof payload.status === "string" && payload.status) {
    chips.push({ k: "Status", v: payload.status });
  }
  return chips;
}

export function ActivityTimeline({ events, onAddNote }: ActivityTimelineProps) {
  const { user } = useAuth();
  const actor = user?.fullName || "Operator";

  const [noteText, setNoteText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const groupedByDay = useMemo(() => {
    const ordered = [...events].sort((a, b) => b.ts - a.ts);
    const groups = new Map<string, BatchEvent[]>();
    for (const ev of ordered) {
      const dayKey = new Date(ev.ts).toLocaleDateString([], {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      const list = groups.get(dayKey) ?? [];
      list.push(ev);
      groups.set(dayKey, list);
    }
    return Array.from(groups.entries());
  }, [events]);

  async function submitNote() {
    if (!onAddNote || !noteText.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onAddNote({ actor, message: noteText.trim() });
      setNoteText("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="flex h-full flex-col rounded-xl border p-4 sm:p-5">
      <CardHeader className="flex flex-row items-center justify-between gap-2 p-0 pb-3">
        <div className="flex items-center gap-2">
          <CardTitle className="text-base font-semibold">Activity</CardTitle>
          <Tooltip>
            <TooltipTrigger
              render={
                <Badge variant="outline" className="cursor-help">
                  Append-only
                </Badge>
              }
            />
            <TooltipContent>
              Events are appended chronologically and never silently overwritten.
            </TooltipContent>
          </Tooltip>
        </div>
        <Badge variant="neutral" className="tabular-nums">
          {events.length}
        </Badge>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3 p-0">
        {onAddNote && (
          <div className="space-y-1.5 rounded-lg border bg-muted/30 p-2.5">
            <div className="flex items-end gap-2">
              <Textarea
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    void submitNote();
                  }
                }}
                placeholder="Add operator note (Ctrl/Cmd + Enter to send)..."
                className="min-h-[44px] resize-none bg-card"
              />
              <Button
                type="button"
                size="icon"
                className="size-10 shrink-0"
                disabled={submitting || !noteText.trim()}
                onClick={() => void submitNote()}
                aria-label="Send operator note"
              >
                <Send className="size-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Posting as <span className="font-medium text-foreground">{actor}</span>
            </p>
          </div>
        )}

        {groupedByDay.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No batch events recorded yet.
          </p>
        ) : (
          <ScrollArea className="h-[280px] pr-3 lg:h-[320px]">
            <div className="space-y-4">
              {groupedByDay.map(([day, dayEvents]) => (
                <div key={day} className="space-y-2">
                  <div className="sticky top-0 z-10 bg-card/95 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
                    {day}
                  </div>
                  <div className="space-y-2">
                    {dayEvents.map((ev) => {
                      const meta = EVENT_META[ev.type] ?? {
                        label: ev.type,
                        dotClass: "bg-status-neutral",
                        icon: ClipboardList,
                      };
                      const chips = payloadChips(ev.payload);

                      return (
                        <div
                          key={ev.id}
                          className="flex items-start gap-2.5 rounded-lg border bg-card px-3 py-2.5 text-sm"
                        >
                          <span
                            className={cn(
                              "mt-1.5 size-2 shrink-0 rounded-full",
                              meta.dotClass,
                            )}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-medium text-foreground">
                                {meta.label}
                              </span>
                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <span className="cursor-help text-xs text-muted-foreground tabular-nums">
                                      {formatRelative(ev.ts)}
                                    </span>
                                  }
                                />
                                <TooltipContent>
                                  {new Date(ev.ts).toLocaleString()}
                                </TooltipContent>
                              </Tooltip>
                            </div>

                            {typeof ev.payload?.note === "string" && ev.payload.note ? (
                              <p className="text-sm text-foreground/90">
                                {ev.payload.note}
                              </p>
                            ) : typeof ev.payload?.message === "string" && ev.payload.message ? (
                              <p className="text-sm text-foreground/90">
                                {ev.payload.message}
                              </p>
                            ) : null}

                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                              <span>{ev.actor}</span>
                              {chips.map((c) => (
                                <Badge
                                  key={`${c.k}-${c.v}`}
                                  variant="outline"
                                  className="h-5 px-2 text-xs"
                                >
                                  <span className="font-normal text-muted-foreground">
                                    {c.k}:
                                  </span>
                                  <span className="font-medium tabular-nums">
                                    {c.v}
                                  </span>
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
