"use client";

import { useState } from "react";
import { Clock, MessageSquarePlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { operatorNoteSchema } from "@/lib/client/api";
import type { BatchEvent } from "@/lib/contracts/index";

interface ActivityTimelineProps {
  events: BatchEvent[];
  onAddNote?: (actor: string, note: string) => Promise<void>;
}

export function ActivityTimeline({ events, onAddNote }: ActivityTimelineProps) {
  const [actor, setActor] = useState("Operator");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const ordered = [...events].sort((a, b) => b.ts - a.ts);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!onAddNote) return;
    setError(null);

    const parsed = operatorNoteSchema.safeParse({ actor, note });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid note.");
      return;
    }

    setBusy(true);
    try {
      await onAddNote(parsed.data.actor, parsed.data.note);
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to append operator note.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="bg-white">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold text-slate-900">
          Append-Only Batch Activity Timeline
        </CardTitle>
        <CardDescription className="text-xs">
          Records batch lifecycle, weights, moisture anchors, recommendations, and operator notes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {onAddNote && (
          <form onSubmit={handleSubmit} className="rounded-lg border bg-slate-50/70 p-3 space-y-2.5">
            <div className="grid gap-2 sm:grid-cols-3">
              <div>
                <Label htmlFor="timeline-actor" className="text-xs">
                  Operator
                </Label>
                <Input
                  id="timeline-actor"
                  value={actor}
                  onChange={(e) => setActor(e.target.value)}
                  className="h-8 text-xs mt-1 bg-white"
                  placeholder="Operator name"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="timeline-note" className="text-xs">
                  Operator Note (turnings, fuel check, visual check)
                </Label>
                <Input
                  id="timeline-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="h-8 text-xs mt-1 bg-white"
                  placeholder="e.g. Turned top tray capsules; smoke clear"
                />
              </div>
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <Button type="submit" size="sm" variant="outline" disabled={busy}>
              <MessageSquarePlus className="mr-1.5 h-3.5 w-3.5" />
              {busy ? "Saving…" : "Add Operator Note"}
            </Button>
          </form>
        )}

        {ordered.length === 0 ? (
          <p className="text-xs text-slate-500">No events recorded yet for this batch.</p>
        ) : (
          <ol className="space-y-2.5 border-l-2 border-slate-200 pl-4">
            {ordered.map((evt) => (
              <li key={evt.id} className="relative space-y-1 text-xs">
                <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-slate-400" />
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {evt.type}
                  </Badge>
                  <span className="font-medium text-slate-800">{evt.actor}</span>
                  <span className="flex items-center gap-1 text-slate-500">
                    <Clock className="h-3 w-3" />
                    {new Date(evt.ts).toLocaleString()}
                  </span>
                </div>
                {Object.keys(evt.payload).length > 0 && (
                  <p className="text-slate-600 break-words">
                    {typeof evt.payload.note === "string"
                      ? evt.payload.note
                      : JSON.stringify(evt.payload)}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
