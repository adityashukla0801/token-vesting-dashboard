export const TARGET_CHAIN_ID = 11155111; // Sepolia

export type Address = `0x${string}`;

export type VestingSchedule = {
  id: string;
  beneficiary: Address;
  totalAmount: bigint;
  released: bigint;
  start: number; // unix seconds
  duration: number; // seconds
  tokenSymbol: string;
  tokenDecimals: number;
};

export type TxPhase =
  | "idle"
  | "wallet_confirm"
  | "pending"
  | "success"
  | "error";

export type WalletState = {
  address: Address | null;
  chainId: number | null;
  isConnecting: boolean;
};
