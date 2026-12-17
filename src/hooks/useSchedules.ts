import { useCallback, useEffect, useState } from "react";
import { listSchedulesFor } from "../api/mockVestingApi";
import type { Address, VestingSchedule } from "../types";

type SchedulesState = {
  status: "idle" | "loading" | "ready" | "error";
  schedules: VestingSchedule[];
};

const EMPTY: SchedulesState = { status: "idle", schedules: [] };

export function useSchedules(address: Address | null) {
  const [state, setState] = useState<SchedulesState>(EMPTY);

  useEffect(() => {
    if (!address) {
      setState(EMPTY);
      return;
    }

    let cancelled = false;
    setState({ status: "loading", schedules: [] });
    listSchedulesFor(address)
      .then((schedules) => {
        if (!cancelled) setState({ status: "ready", schedules });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error", schedules: [] });
      });

    return () => {
      cancelled = true;
    };
  }, [address]);

  const replaceSchedule = useCallback((updated: VestingSchedule) => {
    setState((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) => (s.id === updated.id ? updated : s)),
    }));
  }, []);

  return { ...state, replaceSchedule };
}
