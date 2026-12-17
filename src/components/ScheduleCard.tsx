import { formatTimestamp, formatTokenAmount } from "../lib/format";
import { releasableAmount, vestedAmount, vestingProgressBps } from "../lib/vestingMath";
import type { VestingSchedule } from "../types";

type Props = {
  schedule: VestingSchedule;
  nowSec: number;
  /** Why release is unavailable, or null when it can be triggered. */
  blockedReason: string | null;
  onRelease: () => void;
};

export function ScheduleCard({ schedule, nowSec, blockedReason, onRelease }: Props) {
  const vested = vestedAmount(schedule, nowSec);
  const releasable = releasableAmount(schedule, nowSec);
  const bps = vestingProgressBps(schedule, nowSec);
  const end = schedule.start + schedule.duration;

  const fmt = (amount: bigint) =>
    `${formatTokenAmount(amount, schedule.tokenDecimals)} ${schedule.tokenSymbol}`;

  let status = "Vesting";
  if (bps === 0) status = "Not started";
  else if (bps === 10_000) status = "Fully vested";

  return (
    <article className="card" aria-label={`Schedule #${schedule.id}`}>
      <div className="card-head">
        <h3>Schedule #{schedule.id}</h3>
        <span className="badge">{status}</span>
      </div>

      <progress max={10_000} value={bps} aria-label="Vesting progress" />
      <p className="meta">
        {(bps / 100).toFixed(2)}% · {formatTimestamp(schedule.start)} → {formatTimestamp(end)}
      </p>

      <dl className="amounts">
        <div>
          <dt>Total</dt>
          <dd data-testid="total">{fmt(schedule.totalAmount)}</dd>
        </div>
        <div>
          <dt>Vested</dt>
          <dd data-testid="vested">{fmt(vested)}</dd>
        </div>
        <div>
          <dt>Released</dt>
          <dd data-testid="released">{fmt(schedule.released)}</dd>
        </div>
        <div>
          <dt>Releasable</dt>
          <dd data-testid="releasable">{fmt(releasable)}</dd>
        </div>
      </dl>

      <button type="button" disabled={blockedReason !== null} onClick={onRelease}>
        Release
      </button>
      {blockedReason && <p className="hint">{blockedReason}</p>}
    </article>
  );
}
