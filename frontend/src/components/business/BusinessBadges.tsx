import { Badge } from "@/components/ui/badge";
import type {
  CommercialModel,
  CommercialRecordStatus,
  InvoiceStatus,
  RecordSource,
} from "@/types/business";

export function CommercialModelBadge({ model }: { model: CommercialModel }) {
  if (model === "OWN_AND_SELL") {
    return (
      <Badge variant="ok" dot>
        Own &amp; sell
      </Badge>
    );
  }
  return (
    <Badge variant="info" dot>
      Drying service
    </Badge>
  );
}

export function CommercialStatusBadge({ status }: { status: CommercialRecordStatus }) {
  const map: Record<
    CommercialRecordStatus,
    { variant: "neutral" | "warn" | "ok" | "danger"; label: string }
  > = {
    DRAFT: { variant: "neutral", label: "Draft" },
    IN_PROGRESS: { variant: "warn", label: "In progress" },
    COMPLETED: { variant: "ok", label: "Completed" },
    CANCELLED: { variant: "danger", label: "Cancelled" },
  };
  const cfg = map[status];
  return (
    <Badge variant={cfg.variant} dot>
      {cfg.label}
    </Badge>
  );
}

export function RecordSourceBadge({ source }: { source: RecordSource }) {
  if (source === "LIVE_LINKED") {
    return (
      <Badge variant="ok" dot>
        LIVE linked
      </Badge>
    );
  }
  if (source === "DEMO") {
    return (
      <Badge variant="warn" dot>
        SIM / Demo
      </Badge>
    );
  }
  return (
    <Badge variant="neutral" dot>
      Manual linked
    </Badge>
  );
}

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const map: Record<
    InvoiceStatus,
    { variant: "neutral" | "info" | "warn" | "ok" | "danger"; label: string }
  > = {
    DRAFT: { variant: "neutral", label: "Draft" },
    ISSUED: { variant: "info", label: "Issued" },
    PARTIALLY_PAID: { variant: "warn", label: "Partially paid" },
    PAID: { variant: "ok", label: "Paid" },
    CANCELLED: { variant: "danger", label: "Cancelled" },
  };
  const cfg = map[status];
  return (
    <Badge variant={cfg.variant} dot>
      {cfg.label}
    </Badge>
  );
}
