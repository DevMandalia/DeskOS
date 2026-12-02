import {
  splitReasonLabel,
  timeoutClassOn,
  timeoutNoticeTomorrow,
  todayYmd,
} from "../../contract";
import type { BriefRow } from "@/lib/types";

export function parkRevisitLabel(
  row: Pick<BriefRow, "revisitAt" | "status" | "revisitState">,
  parkedStatus = "Parked",
): string | null {
  if (row.status !== parkedStatus) return null;
  return row.revisitAt ? `Revisit ${row.revisitAt}` : "No revisit date";
}

export function decisionTags(row: BriefRow, today = todayYmd(), waitingStatus = "Waiting on you"): string[] {
  const tags: string[] = [];
  if (row.revisitState === "expired") tags.push("Revisit");
  if (row.needsSplit) tags.push("Needs split");
  if (
    timeoutClassOn() &&
    timeoutNoticeTomorrow(row, today, waitingStatus, { classOn: true })
  ) {
    tags.push("Defaults tomorrow");
  }
  if (row.appliedBy === "timeout") tags.push("Default on timeout");
  return tags;
}

export function DecisionTags({ row, waitingStatus }: { row: BriefRow; waitingStatus?: string }) {
  const tags = decisionTags(row, todayYmd(), waitingStatus);
  if (tags.length === 0) return null;
  return (
    <ul className="decision-tags">
      {tags.map((tag) => (
        <li key={tag} className="decision-tag">
          {tag}
        </li>
      ))}
    </ul>
  );
}

/** Brief fields above the verdict buttons. */
export function DecisionBrief({
  row,
  essentialsOnly = false,
  waitingStatus = "Waiting on you",
  hideOptions = false,
}: {
  row: BriefRow;
  essentialsOnly?: boolean;
  waitingStatus?: string;
  hideOptions?: boolean;
}) {
  const park = parkRevisitLabel(row);
  if (essentialsOnly) {
    if (row.revisitState === "expired") {
      return (
        <div className="decision-brief decision-brief-lite">
          <p className="decision-brief-note">
            Revisit — date passed{row.revisitAt ? ` (${row.revisitAt})` : ""}.
          </p>
        </div>
      );
    }
    return (
      <div className="decision-brief decision-brief-lite">
        <DecisionTags row={row} waitingStatus={waitingStatus} />
      </div>
    );
  }

  const hasContent =
    decisionTags(row, todayYmd(), waitingStatus).length > 0 ||
    row.needsSplit ||
    row.revisitState === "expired" ||
    row.appliedBy === "timeout" ||
    (row.options?.length && !hideOptions) ||
    row.recommendation ||
    park;
  if (!hasContent) return null;

  return (
    <div className="decision-brief">
      <DecisionTags row={row} waitingStatus={waitingStatus} />
      {row.needsSplit ? <p className="decision-brief-note">{splitReasonLabel(row.splitReason)}</p> : null}
      {row.revisitState === "expired" ? (
        <p className="decision-brief-note">Revisit — date passed{row.revisitAt ? ` (${row.revisitAt})` : ""}.</p>
      ) : null}
      {timeoutClassOn() && timeoutNoticeTomorrow(row, todayYmd(), waitingStatus, { classOn: true }) ? (
        <p className="decision-brief-note">This will be applied tomorrow unless you decide or extend the date.</p>
      ) : null}
      {row.appliedBy === "timeout" ? (
        <p className="decision-brief-note">
          Decided in your absence{row.timeoutAppliedChoice ? ` (${row.timeoutAppliedChoice})` : ""}. Reverse this default
          to send it back to Waiting.
        </p>
      ) : null}
      <dl>
        {row.options?.length && !hideOptions ? (
          <div className="decision-brief-row">
            <dt>Options</dt>
            <dd>
              <ol>
                {row.options.map((option) => (
                  <li key={option}>{option}</li>
                ))}
              </ol>
            </dd>
          </div>
        ) : null}
        {row.recommendation ? (
          <div className="decision-brief-row">
            <dt>Recommendation</dt>
            <dd>{row.recommendation}</dd>
          </div>
        ) : null}
        {park ? (
          <div className="decision-brief-row">
            <dt>Parked until</dt>
            <dd>{park === "No revisit date" ? park : park.replace("Revisit ", "")}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
