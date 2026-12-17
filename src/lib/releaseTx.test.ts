import { describe, expect, it } from "vitest";
import { IDLE_TX, txReducer, type TxEvent, type TxState } from "./releaseTx";

const request: TxEvent = { type: "request", scheduleId: "1", amount: 500n };

function run(events: TxEvent[], from: TxState = IDLE_TX): TxState {
  return events.reduce(txReducer, from);
}

describe("txReducer", () => {
  it("walks idle -> wallet_confirm -> pending -> success", () => {
    expect(run([request])).toEqual({ phase: "wallet_confirm", scheduleId: "1", amount: 500n });
    expect(run([request, { type: "confirm" }]).phase).toBe("pending");
    expect(run([request, { type: "confirm" }, { type: "mined" }])).toEqual({
      phase: "success",
      scheduleId: "1",
      amount: 500n,
    });
  });

  it("goes to error when the wallet rejects", () => {
    expect(run([request, { type: "reject", message: "nope" }])).toEqual({
      phase: "error",
      scheduleId: "1",
      message: "nope",
    });
  });

  it("goes to error when the pending tx fails", () => {
    const state = run([request, { type: "confirm" }, { type: "fail", message: "reverted" }]);
    expect(state).toEqual({ phase: "error", scheduleId: "1", message: "reverted" });
  });

  it("ignores events that don't belong to the current phase", () => {
    expect(run([{ type: "confirm" }])).toBe(IDLE_TX);
    expect(run([{ type: "mined" }])).toBe(IDLE_TX);

    const waiting = run([request]);
    expect(txReducer(waiting, { type: "mined" })).toBe(waiting);
    expect(txReducer(waiting, { type: "request", scheduleId: "2", amount: 1n })).toBe(waiting);

    const pending = run([request, { type: "confirm" }]);
    expect(txReducer(pending, { type: "reject", message: "too late" })).toBe(pending);
    expect(txReducer(pending, request)).toBe(pending);
  });

  it("resets back to idle from any phase", () => {
    expect(run([request, { type: "reset" }])).toBe(IDLE_TX);
    expect(run([request, { type: "confirm" }, { type: "mined" }, { type: "reset" }])).toBe(
      IDLE_TX,
    );
  });
});
