import { describe, expect, it } from "vitest";
import { formatTokenAmount, shortAddress } from "./format";

describe("formatTokenAmount", () => {
  it("groups thousands and drops trailing zeros", () => {
    expect(formatTokenAmount(500_000n * 10n ** 18n, 18)).toBe("500,000");
    expect(formatTokenAmount(0n, 18)).toBe("0");
    expect(formatTokenAmount(1_500_000n, 6)).toBe("1.5");
  });

  it("truncates instead of rounding", () => {
    expect(formatTokenAmount(1_999_999n, 6)).toBe("1.9999");
    expect(formatTokenAmount(1n, 18)).toBe("0");
  });
});

describe("shortAddress", () => {
  it("keeps the first and last characters", () => {
    expect(shortAddress("0x1111111111111111111111111111111111111111")).toBe("0x1111…1111");
  });
});
