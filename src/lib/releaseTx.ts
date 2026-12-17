export type TxState =
  | { phase: "idle" }
  | { phase: "wallet_confirm"; scheduleId: string; amount: bigint }
  | { phase: "pending"; scheduleId: string; amount: bigint }
  | { phase: "success"; scheduleId: string; amount: bigint }
  | { phase: "error"; scheduleId: string; message: string };

export type TxEvent =
  | { type: "request"; scheduleId: string; amount: bigint }
  | { type: "confirm" }
  | { type: "reject"; message: string }
  | { type: "mined" }
  | { type: "fail"; message: string }
  | { type: "reset" };

export const IDLE_TX: TxState = { phase: "idle" };

/**
 * idle -> wallet_confirm -> pending -> success | error
 * Events that don't make sense for the current phase are ignored.
 */
export function txReducer(state: TxState, event: TxEvent): TxState {
  switch (event.type) {
    case "request":
      return state.phase === "idle"
        ? { phase: "wallet_confirm", scheduleId: event.scheduleId, amount: event.amount }
        : state;
    case "confirm":
      return state.phase === "wallet_confirm" ? { ...state, phase: "pending" } : state;
    case "reject":
      return state.phase === "wallet_confirm"
        ? { phase: "error", scheduleId: state.scheduleId, message: event.message }
        : state;
    case "mined":
      return state.phase === "pending" ? { ...state, phase: "success" } : state;
    case "fail":
      return state.phase === "pending"
        ? { phase: "error", scheduleId: state.scheduleId, message: event.message }
        : state;
    case "reset":
      return state.phase === "idle" ? state : IDLE_TX;
  }
}
