import { useEffect, useReducer, useRef, useState } from "react";
import { release } from "./api/mockVestingApi";
import { ScheduleCard } from "./components/ScheduleCard";
import { TxStatus } from "./components/TxStatus";
import { DEMO_NOW_SEC } from "./data/seed";
import { useSchedules } from "./hooks/useSchedules";
import { formatTimestamp, shortAddress } from "./lib/format";
import { IDLE_TX, txReducer } from "./lib/releaseTx";
import { releasableAmount } from "./lib/vestingMath";
import type { VestingSchedule } from "./types";
import { useMockWallet } from "./wallet/MockWalletProvider";

const CHAIN_NAMES: Record<number, string> = {
  1: "Ethereum Mainnet",
  11155111: "Sepolia",
};

function chainName(chainId: number | null): string {
  if (chainId === null) return "unknown network";
  return CHAIN_NAMES[chainId] ?? `chain ${chainId}`;
}

const CLOCK_STEPS = [
  { label: "+250s", seconds: 250 },
  { label: "+1 day", seconds: 86_400 },
];

type AppProps = {
  /** Starting value of the demo clock (unix seconds). Tests pass this explicitly. */
  initialNowSec?: number;
};

export default function App({ initialNowSec = DEMO_NOW_SEC }: AppProps) {
  const wallet = useMockWallet();
  const { address, chainId, targetChainId } = wallet;

  const [nowSec, setNowSec] = useState(initialNowSec);
  const { status, schedules, replaceSchedule } = useSchedules(address);
  const [tx, dispatch] = useReducer(txReducer, IDLE_TX);

  // Bumped on account change so a release started by the previous account can't touch the new tx state.
  const txRun = useRef(0);
  useEffect(() => {
    txRun.current += 1;
    dispatch({ type: "reset" });
  }, [address]);

  const connected = address !== null;
  const wrongNetwork = connected && chainId !== targetChainId;
  const txSchedule =
    tx.phase === "idle" ? undefined : schedules.find((s) => s.id === tx.scheduleId);

  function blockedReason(schedule: VestingSchedule): string | null {
    if (!address || schedule.beneficiary.toLowerCase() !== address.toLowerCase()) {
      return "Only the beneficiary can release.";
    }
    if (wrongNetwork) return `Switch to ${chainName(targetChainId)} to release.`;
    if (releasableAmount(schedule, nowSec) <= 0n) return "Nothing to release right now.";
    if (tx.phase !== "idle") return "Finish the current transaction first.";
    return null;
  }

  function requestRelease(schedule: VestingSchedule) {
    if (blockedReason(schedule) !== null) return;
    dispatch({
      type: "request",
      scheduleId: schedule.id,
      amount: releasableAmount(schedule, nowSec),
    });
  }

  async function confirmRelease() {
    if (tx.phase !== "wallet_confirm" || !address) return;
    if (wrongNetwork) {
      dispatch({ type: "reject", message: "Wallet is on the wrong network." });
      return;
    }

    const run = txRun.current;
    dispatch({ type: "confirm" });
    try {
      const result = await release(tx.scheduleId, address, tx.amount);
      if (result.ok) replaceSchedule(result.schedule);
      if (run !== txRun.current) return;
      dispatch(result.ok ? { type: "mined" } : { type: "fail", message: result.error });
    } catch (err) {
      if (run !== txRun.current) return;
      dispatch({
        type: "fail",
        message: err instanceof Error ? err.message : "Transaction failed",
      });
    }
  }

  function renderSchedules() {
    if (!address) {
      return <p className="hint">Connect a wallet to see your vesting schedules.</p>;
    }
    if (status === "error") {
      return <p className="hint">Could not load schedules. Try reconnecting.</p>;
    }
    if (status !== "ready") {
      return <p className="hint">Loading schedules…</p>;
    }
    if (schedules.length === 0) {
      return (
        <p className="hint">
          No vesting schedules for {shortAddress(address)}. This account is not a
          beneficiary, so there is nothing to release.
        </p>
      );
    }
    return (
      <div className="schedule-list">
        {schedules.map((schedule) => (
          <ScheduleCard
            key={schedule.id}
            schedule={schedule}
            nowSec={nowSec}
            blockedReason={blockedReason(schedule)}
            onRelease={() => requestRelease(schedule)}
          />
        ))}
      </div>
    );
  }

  return (
    <main className="app">
      <header className="header">
        <div>
          <h1>Token Vesting Dashboard</h1>
          <p className="hint">
            Demo clock: {formatTimestamp(nowSec)} ({nowSec})
          </p>
        </div>
        <div className="wallet-panel">
          {address ? (
            <>
              <div className="mono" title={address}>
                {shortAddress(address)}
              </div>
              <div className="meta">
                {chainName(chainId)} ({chainId ?? "—"})
              </div>
              <button type="button" onClick={() => wallet.disconnect()}>
                Disconnect
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={wallet.isConnecting}
              onClick={() => wallet.connect()}
            >
              {wallet.isConnecting ? "Connecting…" : "Connect Wallet"}
            </button>
          )}
        </div>
      </header>

      {wrongNetwork && (
        <div className="banner" role="alert">
          <span>
            Wrong network. Your wallet is on {chainName(chainId)}, releases are disabled
            until you switch to {chainName(targetChainId)}.
          </span>
          <button type="button" onClick={() => wallet.switchChain(targetChainId)}>
            Switch to {chainName(targetChainId)}
          </button>
        </div>
      )}

      <section className="panel">
        <h2>Schedules</h2>
        {renderSchedules()}
      </section>

      {connected && (
        <section className="panel">
          <h2>Release</h2>
          <TxStatus
            tx={tx}
            schedule={txSchedule}
            onConfirm={confirmRelease}
            onReject={() =>
              dispatch({ type: "reject", message: "Request rejected in wallet." })
            }
            onDismiss={() => dispatch({ type: "reset" })}
          />
        </section>
      )}

      <section className="panel">
        <h2>Demo controls</h2>
        <p className="hint">
          Not part of the product. Switch account / network and move the clock to try the
          different states.
        </p>
        <div className="row">
          {wallet.availableAccounts.map((account) => (
            <button
              key={account}
              type="button"
              className="secondary"
              disabled={!connected || account === address}
              onClick={() => wallet.switchAccount(account)}
            >
              Use {shortAddress(account)}
            </button>
          ))}
        </div>
        <div className="row">
          <button
            type="button"
            className="secondary"
            disabled={!connected}
            onClick={() => wallet.switchChain(1)}
          >
            Switch to wrong network
          </button>
          <button
            type="button"
            className="secondary"
            disabled={!connected}
            onClick={() => wallet.switchChain(targetChainId)}
          >
            Switch to target network
          </button>
        </div>
        <div className="row">
          {CLOCK_STEPS.map((step) => (
            <button
              key={step.label}
              type="button"
              className="secondary"
              onClick={() => setNowSec((t) => t + step.seconds)}
            >
              Clock {step.label}
            </button>
          ))}
          <button
            type="button"
            className="secondary"
            onClick={() => setNowSec(initialNowSec)}
          >
            Reset clock
          </button>
        </div>
      </section>
    </main>
  );
}
