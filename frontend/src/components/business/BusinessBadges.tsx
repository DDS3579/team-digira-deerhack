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
      <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800">
        OWN &amp; SELL
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-sky-300 bg-sky-50 text-sky-800">
      DRYING SERVICE
    </Badge>
  );
}

export function CommercialStatusBadge({ status }: { status: CommercialRecordStatus }) {
  const styles: Record<CommercialRecordStatus, string> = {
    DRAFT: "border-slate-300 bg-slate-50 text-slate-700",
    IN_PROGRESS: "border-amber-300 bg-amber-50 text-amber-800",
    COMPLETED: "border-emerald-300 bg-emerald-50 text-emerald-800",
    CANCELLED: "border-red-300 bg-red-50 text-red-700",
  };
  return (
    <Badge variant="outline" className={styles[status]}>
      {status.replace("_", " ")}
    </Badge>
  );
}

export function RecordSourceBadge({ source }: { source: RecordSource }) {
  if (source === "LIVE_LINKED") {
    return (
      <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800">
        LIVE LINKED
      </Badge>
    );
  }
  if (source === "DEMO") {
    return (
      <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
        SIMULATION / DEMO
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-slate-300 bg-slate-100 text-slate-700">
      MANUAL LINKED
    </Badge>
  );
}

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const styles: Record<InvoiceStatus, string> = {
    DRAFT: "border-slate-300 bg-slate-50 text-slate-700",
    ISSUED: "border-blue-300 bg-blue-50 text-blue-800",
    PARTIALLY_PAID: "border-amber-300 bg-amber-50 text-amber-800",
    PAID: "border-emerald-300 bg-emerald-50 text-emerald-800",
    CANCELLED: "border-red-300 bg-red-50 text-red-700",
  };
  return (
    <Badge variant="outline" className={styles[status]}>
      {status.replace("_", " ")}
    </Badge>
  );
}
