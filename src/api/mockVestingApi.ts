import type { Address, VestingSchedule } from "../types";
import { seedSchedules } from "../data/seed";

export type ReleaseResult =
  | { ok: true; schedule: VestingSchedule }
  | { ok: false; error: string };

/**
 * In-memory mock of a vesting vault.
 * Candidates may replace this with wagmi/viem reads/writes if desired.
 */
let schedules: VestingSchedule[] = structuredClone(seedSchedules).map((s) => ({
  ...s,
  totalAmount: BigInt(s.totalAmount),
  released: BigInt(s.released),
}));

export async function listSchedulesFor(beneficiary: Address): Promise<VestingSchedule[]> {
  await delay(120);
  return schedules
    .filter((s) => s.beneficiary.toLowerCase() === beneficiary.toLowerCase())
    .map((s) => ({ ...s }));
}

export async function release(
  scheduleId: string,
  caller: Address,
  releasable: bigint,
): Promise<ReleaseResult> {
  await delay(200); // wallet_confirm simulation happens in UI before calling this
  const schedule = schedules.find((s) => s.id === scheduleId);
  if (!schedule) {
    return { ok: false, error: "Schedule not found" };
  }
  if (schedule.beneficiary.toLowerCase() !== caller.toLowerCase()) {
    return { ok: false, error: "Caller is not the beneficiary" };
  }
  if (releasable <= 0n) {
    return { ok: false, error: "Nothing releasable" };
  }

  await delay(250); // pending / mined simulation
  schedule.released += releasable;
  return { ok: true, schedule: { ...schedule } };
}

export function __resetMockSchedulesForTests(): void {
  schedules = structuredClone(seedSchedules).map((s) => ({
    ...s,
    totalAmount: BigInt(s.totalAmount),
    released: BigInt(s.released),
  }));
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
