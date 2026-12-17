import type { VestingSchedule } from "../types";

/**
 * Linear vesting with integer (floor) division, same rounding a contract would do.
 *
 * At time `nowSec`:
 * - if nowSec <= start: vested = 0
 * - if nowSec >= start + duration: vested = totalAmount
 * - else: vested = totalAmount * (nowSec - start) / duration
 * - releasable = vested - released
 */
export function vestedAmount(schedule: VestingSchedule, nowSec: number): bigint {
  const { start, duration, totalAmount } = schedule;
  if (nowSec <= start) return 0n;
  if (duration <= 0 || nowSec >= start + duration) return totalAmount;

  const elapsed = BigInt(Math.floor(nowSec) - start);
  return (totalAmount * elapsed) / BigInt(duration);
}

export function releasableAmount(schedule: VestingSchedule, nowSec: number): bigint {
  const releasable = vestedAmount(schedule, nowSec) - schedule.released;
  // released > vested should never happen on-chain, but don't show a negative balance if it does
  return releasable > 0n ? releasable : 0n;
}

/** Time-based progress in basis points (0..10000). */
export function vestingProgressBps(schedule: VestingSchedule, nowSec: number): number {
  const { start, duration } = schedule;
  if (nowSec <= start) return 0;
  if (duration <= 0 || nowSec >= start + duration) return 10_000;
  return Math.floor(((nowSec - start) * 10_000) / duration);
}
