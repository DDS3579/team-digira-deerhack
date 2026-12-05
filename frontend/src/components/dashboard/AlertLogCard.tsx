"use client";

import { useState } from "react";
import { ChevronDown, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { AlertEvent, TemperatureBand } from "@/lib/contracts";
import { cn } from "@/lib/utils";

interface AlertLogCardProps {
  alerts: readonly AlertEvent[];
}

const BAND_DOT: Record<TemperatureBand, string> = {
  low: "bg-chart-low",
  main: "bg-chart-main",
  final: "bg-chart-final",
  over: "bg-chart-over",
};

function AlertRow({ alert }: { alert: AlertEvent }) {
  const timeStr = new Date(alert.ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <div className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2 text-sm">
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {timeStr}
            </span>
            <span className="min-w-0 flex-1 truncate text-foreground">
              {alert.message}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 font-medium tabular-nums">
              <span
                className={cn("size-2 rounded-full", BAND_DOT[alert.band])}
                aria-hidden="true"
              />
              {alert.temperatureC.toFixed(1)} °C
            </span>
          </div>
        }
      />
      <TooltipContent>
        Reading seq #{alert.seq} · {new Date(alert.ts).toLocaleString()}
      </TooltipContent>
    </Tooltip>
  );
}

export function AlertLogCard({ alerts }: AlertLogCardProps) {
  const [showAllMobile, setShowAllMobile] = useState(false);
  const ordered = [...alerts].sort((a, b) => b.ts - a.ts);

  if (ordered.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-3 text-sm text-muted-foreground">
        <span>No band changes yet</span>
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                className="inline-flex text-muted-foreground hover:text-foreground"
                aria-label="Alert trigger rule"
              >
                <Info className="size-3.5" />
              </button>
            }
          />
          <TooltipContent>
            Band-change alerts trigger after 3 consecutive readings in a new band.
          </TooltipContent>
        </Tooltip>
      </div>
    );
  }

  const mobilePreview = ordered.slice(0, 5);
  const remainingCount = Math.max(0, ordered.length - 5);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Band transitions</span>
        <Badge variant="neutral" className="tabular-nums">
          {ordered.length}
        </Badge>
      </div>

      {/* Desktop list */}
      <div className="hidden space-y-2 lg:block">
        {ordered.map((alert) => (
          <AlertRow key={`${alert.seq}-${alert.ts}`} alert={alert} />
        ))}
      </div>

      {/* Mobile list: first 5 + Collapsible for rest to prevent nested scroll trap */}
      <div className="space-y-2 lg:hidden">
        {mobilePreview.map((alert) => (
          <AlertRow key={`${alert.seq}-${alert.ts}`} alert={alert} />
        ))}

        {remainingCount > 0 && (
          <Collapsible open={showAllMobile} onOpenChange={setShowAllMobile}>
            <CollapsibleContent className="space-y-2 pt-1">
              {ordered.slice(5).map((alert) => (
                <AlertRow key={`${alert.seq}-${alert.ts}`} alert={alert} />
              ))}
            </CollapsibleContent>
            <CollapsibleTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mt-1 w-full text-xs"
                />
              }
            >
              <ChevronDown
                className={cn(
                  "size-3.5 transition-transform",
                  showAllMobile && "rotate-180",
                )}
              />
              {showAllMobile
                ? "Show fewer"
                : `Show all (${remainingCount} more)`}
            </CollapsibleTrigger>
          </Collapsible>
        )}
      </div>
    </div>
  );
}
