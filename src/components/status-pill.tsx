import { STATUS } from "@/lib/decide";

/** Colors v2 V3 status tones: neutral pill, one saturated dot. */
const TONE: Record<string, string> = {
  [STATUS.waiting]: "waiting",
  [STATUS.inFlight]: "info",
  [STATUS.parked]: "local",
  [STATUS.done]: "done",
  [STATUS.declined]: "failed",
};

export function StatusPill({ status, label }: { status: string | null; label?: string }) {
  const tone = status ? TONE[status] : undefined;
  return (
    <span className="status-pill" data-status={tone ?? "none"}>
      <span className="status-dot" aria-hidden="true" />
      {label ?? status ?? "No status"}
    </span>
  );
}
