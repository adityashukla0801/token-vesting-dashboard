/** Formats a raw token amount for display. Extra fraction digits are truncated, not rounded. */
export function formatTokenAmount(
  amount: bigint,
  decimals: number,
  maxFractionDigits = 4,
): string {
  const base = 10n ** BigInt(decimals);
  const whole = (amount / base).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fraction = (amount % base)
    .toString()
    .padStart(decimals, "0")
    .slice(0, maxFractionDigits)
    .replace(/0+$/, "");

  return fraction ? `${whole}.${fraction}` : whole;
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function formatTimestamp(unixSec: number): string {
  return `${new Date(unixSec * 1000).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}
