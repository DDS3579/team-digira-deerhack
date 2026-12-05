import { Badge } from "@/components/ui/badge";
import type { DataSource, TemperatureBand } from "@/lib/contracts";
import type {
  BatchStatus,
  DeviceHealthStatus,
  ProcessProfile,
  ProcessProfileStatus,
} from "@/lib/contracts/index";
import { DEMO_PROCESS_PROFILE } from "@/lib/client/mock-adapter";

export function SourceBadge({ source }: { source: DataSource }) {
  if (source === "sim") {
    return (
      <Badge variant="warn" dot>
        SIM
      </Badge>
    );
  }
  return (
    <Badge variant="ok" dot pulseDot>
      LIVE
    </Badge>
  );
}

export function BandBadge({
  band,
  profile = DEMO_PROCESS_PROFILE,
}: {
  band: TemperatureBand | null;
  profile?: ProcessProfile;
}) {
  if (!band) {
    return (
      <Badge variant="neutral" dot>
        No reading
      </Badge>
    );
  }

  const { lowMaxC, mainMinC, mainMaxC, finishMaxC } = profile.bands;

  if (band === "low") {
    return (
      <Badge variant="warn" dot>
        Low (&lt;{lowMaxC}°C)
      </Badge>
    );
  }
  if (band === "main") {
    return (
      <Badge variant="ok" dot>
        Main ({mainMinC}–{mainMaxC}°C)
      </Badge>
    );
  }
  if (band === "final") {
    return (
      <Badge variant="warn" dot>
        Final ({mainMaxC}–{finishMaxC}°C)
      </Badge>
    );
  }
  return (
    <Badge variant="danger" dot>
      Over (&gt;{finishMaxC}°C)
    </Badge>
  );
}

export function BatchStatusBadge({ status }: { status: BatchStatus }) {
  if (status === "active") {
    return (
      <Badge variant="ok" dot>
        Active
      </Badge>
    );
  }
  if (status === "completed") {
    return (
      <Badge variant="info" dot>
        Completed
      </Badge>
    );
  }
  return (
    <Badge variant="neutral" dot>
      Archived
    </Badge>
  );
}

export function ProfileStatusBadge({ status }: { status: ProcessProfileStatus }) {
  if (status === "validated") {
    return (
      <Badge variant="ok" dot>
        Validated profile
      </Badge>
    );
  }
  return (
    <Badge variant="warn" dot>
      DEMO PROFILE
    </Badge>
  );
}

export function DeviceStateBadge({
  status,
  ageSeconds,
}: {
  status: DeviceHealthStatus;
  ageSeconds?: number | null;
}) {
  const ageSuffix =
    ageSeconds !== null && ageSeconds !== undefined
      ? ` · ${Math.round(ageSeconds)}s ago`
      : "";

  if (status === "online") {
    return (
      <Badge variant="ok" dot pulseDot className="tabular-nums">
        Online{ageSuffix}
      </Badge>
    );
  }
  if (status === "delayed") {
    return (
      <Badge variant="warn" dot className="tabular-nums">
        Delayed{ageSuffix}
      </Badge>
    );
  }
  if (status === "offline") {
    return (
      <Badge variant="danger" dot className="tabular-nums">
        Offline{ageSuffix}
      </Badge>
    );
  }
  return (
    <Badge variant="neutral" dot>
      Never seen
    </Badge>
  );
}
