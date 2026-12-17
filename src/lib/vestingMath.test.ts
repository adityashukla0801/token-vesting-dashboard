import { describe, expect, it } from "vitest";
import { releasableAmount, vestedAmount, vestingProgressBps } from "./vestingMath";
import type { VestingSchedule } from "../types";
import { BENEFICIARY_A, DEMO_NOW_SEC, seedSchedules } from "../data/seed";

const base: VestingSchedule = {
  id: "t",
  beneficiary: BENEFICIARY_A,
  totalAmount: 1_000n,
  released: 0n,
  start: 100,
  duration: 100,
  tokenSymbol: "DEMO",
  tokenDecimals: 18,
};

describe("vestedAmount", () => {
  it("is zero before and exactly at start", () => {
    expect(vestedAmount(base, 0)).toBe(0n);
    expect(vestedAmount(base, 50)).toBe(0n);
    expect(vestedAmount(base, 100)).toBe(0n);
  });

  it("is exact mid-vesting", () => {
    expect(vestedAmount(base, 101)).toBe(10n);
    expect(vestedAmount(base, 125)).toBe(250n);
    expect(vestedAmount(base, 150)).toBe(500n);
    expect(vestedAmount(base, 199)).toBe(990n);
  });

  it("is the full amount at the end and stays there", () => {
    expect(vestedAmount(base, 200)).toBe(1_000n);
    expect(vestedAmount(base, 10_000)).toBe(1_000n);
  });

  it("floors when the amount does not divide evenly", () => {
    const uneven = { ...base, totalAmount: 1_000n, start: 0, duration: 3 };
    expect(vestedAmount(uneven, 1)).toBe(333n);
    expect(vestedAmount(uneven, 2)).toBe(666n);
    expect(vestedAmount(uneven, 3)).toBe(1_000n);
  });

  it("does not lose precision on 18-decimal amounts", () => {
    // 1,000,000 tokens, halfway through
    expect(vestedAmount(seedSchedules[0], DEMO_NOW_SEC)).toBe(500_000n * 10n ** 18n);

    const odd = { ...base, totalAmount: 10n ** 24n + 1n, start: 0, duration: 7 };
    expect(vestedAmount(odd, 3)).toBe(((10n ** 24n + 1n) * 3n) / 7n);
  });

  it("treats a zero duration as a cliff at start", () => {
    const cliff = { ...base, duration: 0 };
    expect(vestedAmount(cliff, 100)).toBe(0n);
    expect(vestedAmount(cliff, 101)).toBe(1_000n);
  });
});

describe("releasableAmount", () => {
  it("equals vested when nothing was released", () => {
    expect(releasableAmount(base, 150)).toBe(500n);
  });

  it("subtracts prior releases", () => {
    expect(releasableAmount({ ...base, released: 200n }, 150)).toBe(300n);
    expect(releasableAmount({ ...base, released: 500n }, 150)).toBe(0n);
    expect(releasableAmount({ ...base, released: 200n }, 200)).toBe(800n);
  });

  it("is zero before start and once everything is released", () => {
    expect(releasableAmount(base, 50)).toBe(0n);
    expect(releasableAmount({ ...base, released: 1_000n }, 500)).toBe(0n);
  });

  it("never goes negative if released is ahead of vested", () => {
    expect(releasableAmount({ ...base, released: 600n }, 150)).toBe(0n);
  });

  it("matches the seed data at the demo clock", () => {
    const unit = 10n ** 18n;
    expect(releasableAmount(seedSchedules[0], DEMO_NOW_SEC)).toBe(500_000n * unit);
    expect(releasableAmount(seedSchedules[1], DEMO_NOW_SEC)).toBe(400_000n * unit);
    expect(releasableAmount(seedSchedules[2], DEMO_NOW_SEC)).toBe(0n);
  });
});

describe("vestingProgressBps", () => {
  it("goes from 0 to 10000 and clamps outside the window", () => {
    expect(vestingProgressBps(base, 0)).toBe(0);
    expect(vestingProgressBps(base, 100)).toBe(0);
    expect(vestingProgressBps(base, 125)).toBe(2_500);
    expect(vestingProgressBps(base, 150)).toBe(5_000);
    expect(vestingProgressBps(base, 200)).toBe(10_000);
    expect(vestingProgressBps(base, 999)).toBe(10_000);
  });
});
