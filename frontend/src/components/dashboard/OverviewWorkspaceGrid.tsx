"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { AlertLogCard } from "@/components/dashboard/AlertLogCard";
import { CopilotPanel } from "@/components/dashboard/CopilotPanel";
import type { AlertEvent } from "@/lib/contracts";
import type {
  AcknowledgeRecommendationInput,
  Recommendation,
} from "@/lib/contracts/index";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-56" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="rounded-xl border p-4 sm:p-5">
            <CardHeader className="p-0 pb-3">
              <Skeleton className="h-4 w-28" />
            </CardHeader>
            <CardContent className="space-y-3 p-0">
              <Skeleton className="h-10 w-24" />
              <Skeleton className="h-5 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="rounded-xl border p-5 xl:col-span-8">
          <Skeleton className="h-[280px] w-full" />
        </Card>
        <Card className="rounded-xl border p-5 xl:col-span-4">
          <Skeleton className="h-[280px] w-full" />
        </Card>
      </div>
    </div>
  );
}

interface RightAlertsTabsProps {
  recommendations: Recommendation[];
  alerts: readonly AlertEvent[];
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

export function RightAlertsTabs({
  recommendations,
  alerts,
  onRunCheck,
  onAcknowledge,
  running,
  lastCheckedAt,
  mocked,
  isSim,
}: RightAlertsTabsProps) {
  const openCount = recommendations.filter((r) => r.status === "open").length;

  return (
    <Card id="alerts-tabs-card" className="flex h-full flex-col rounded-xl border p-4 sm:p-5">
      <Tabs defaultValue="checks" className="flex h-full flex-col">
        <TabsList variant="line" className="w-full justify-start border-b pb-0">
          <TabsTrigger value="checks" className="gap-1.5">
            Recommendations
            <Badge variant={openCount > 0 ? "warn" : "neutral"} className="h-5 px-1.5 text-xs tabular-nums">
              {openCount}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="alerts" className="gap-1.5">
            Band alerts
            <Badge variant="neutral" className="h-5 px-1.5 text-xs tabular-nums">
              {alerts.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="checks" className="mt-4 flex-1">
          <ScrollArea className="lg:h-[340px] lg:pr-3">
            <CopilotPanel
              recommendations={recommendations}
              onRunCheck={onRunCheck}
              onAcknowledge={onAcknowledge}
              running={running}
              lastCheckedAt={lastCheckedAt}
              mocked={mocked}
              isSim={isSim}
            />
          </ScrollArea>
        </TabsContent>

        <TabsContent value="alerts" className="mt-4 flex-1">
          <ScrollArea className="lg:h-[340px] lg:pr-3">
            <AlertLogCard alerts={alerts} />
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </Card>
  );
}
