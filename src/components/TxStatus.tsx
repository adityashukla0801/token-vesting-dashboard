import { formatTokenAmount } from "../lib/format";
import type { TxState } from "../lib/releaseTx";
import type { TxPhase, VestingSchedule } from "../types";

const PHASE_LABEL: Record<TxPhase, string> = {
  idle: "Idle",
  wallet_confirm: "Waiting for wallet",
  pending: "Pending",
  success: "Success",
  error: "Failed",
};

type Props = {
  tx: TxState;
  schedule: VestingSchedule | undefined;
  onConfirm: () => void;
  onReject: () => void;
  onDismiss: () => void;
};

export function TxStatus({ tx, schedule, onConfirm, onReject, onDismiss }: Props) {
  const fmt = (amount: bigint) =>
    schedule
      ? `${formatTokenAmount(amount, schedule.tokenDecimals)} ${schedule.tokenSymbol}`
      : amount.toString();

  return (
    <div className={`tx tx-${tx.phase}`} role="status">
      <p className="meta">
        Status: <strong data-phase={tx.phase}>{PHASE_LABEL[tx.phase]}</strong>
      </p>

      {tx.phase === "idle" && (
        <p className="hint">No transaction in progress. Pick a schedule and hit Release.</p>
      )}

      {tx.phase === "wallet_confirm" && (
        <>
          <p>
            Confirm in your wallet: release {fmt(tx.amount)} from schedule #{tx.scheduleId}.
          </p>
          <div className="row">
            <button type="button" onClick={onConfirm}>
              Confirm
            </button>
            <button type="button" className="secondary" onClick={onReject}>
              Reject
            </button>
          </div>
          <p className="hint">Mock wallet prompt. A real wallet shows this in its own popup.</p>
        </>
      )}

      {tx.phase === "pending" && <p>Transaction submitted, waiting for it to be mined…</p>}

      {tx.phase === "success" && (
        <>
          <p>
            Released {fmt(tx.amount)} from schedule #{tx.scheduleId}.
          </p>
          <button type="button" onClick={onDismiss}>
            Done
          </button>
        </>
      )}

      {tx.phase === "error" && (
        <>
          <p>Release failed: {tx.message}</p>
          <button type="button" onClick={onDismiss}>
            Dismiss
          </button>
        </>
      )}
    </div>
  );
}
