import type { Address, VestingSchedule } from "../types";

/** Deterministic seed data for the take-home. Do not rely on Date.now() in tests. */
export const DEMO_NOW_SEC = 1_700_000_000;

export const BENEFICIARY_A = "0x1111111111111111111111111111111111111111" as Address;
export const BENEFICIARY_B = "0x2222222222222222222222222222222222222222" as Address;
export const STRANGER = "0x9999999999999999999999999999999999999999" as Address;

export const seedSchedules: VestingSchedule[] = [
  {
    id: "1",
    beneficiary: BENEFICIARY_A,
    totalAmount: 1_000_000n * 10n ** 18n,
    released: 0n,
    start: DEMO_NOW_SEC - 500,
    duration: 1000,
    tokenSymbol: "DEMO",
    tokenDecimals: 18,
  },
  {
    id: "2",
    beneficiary: BENEFICIARY_A,
    totalAmount: 500_000n * 10n ** 18n,
    released: 100_000n * 10n ** 18n,
    start: DEMO_NOW_SEC - 2000,
    duration: 1000,
    tokenSymbol: "DEMO",
    tokenDecimals: 18,
  },
  {
    id: "3",
    beneficiary: BENEFICIARY_B,
    totalAmount: 250_000n * 10n ** 18n,
    released: 0n,
    start: DEMO_NOW_SEC + 3600,
    duration: 86400,
    tokenSymbol: "DEMO",
    tokenDecimals: 18,
  },
];
