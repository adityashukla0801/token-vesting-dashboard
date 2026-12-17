import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Address, WalletState } from "../types";
import { TARGET_CHAIN_ID } from "../types";
import { BENEFICIARY_A, BENEFICIARY_B, STRANGER } from "../data/seed";

type MockWalletContextValue = WalletState & {
  targetChainId: number;
  connect: (account?: Address) => Promise<void>;
  disconnect: () => void;
  switchAccount: (account: Address) => void;
  switchChain: (chainId: number) => void;
  availableAccounts: Address[];
};

const MockWalletContext = createContext<MockWalletContextValue | null>(null);

const ACCOUNTS: Address[] = [BENEFICIARY_A, BENEFICIARY_B, STRANGER];

export function MockWalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<Address | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const connect = useCallback(async (account: Address = BENEFICIARY_A) => {
    setIsConnecting(true);
    await new Promise((r) => setTimeout(r, 150));
    setAddress(account);
    setChainId(TARGET_CHAIN_ID);
    setIsConnecting(false);
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null);
    setChainId(null);
  }, []);

  const switchAccount = useCallback((account: Address) => {
    setAddress(account);
  }, []);

  const switchChain = useCallback((nextChainId: number) => {
    setChainId(nextChainId);
  }, []);

  const value = useMemo(
    () => ({
      address,
      chainId,
      isConnecting,
      targetChainId: TARGET_CHAIN_ID,
      connect,
      disconnect,
      switchAccount,
      switchChain,
      availableAccounts: ACCOUNTS,
    }),
    [address, chainId, isConnecting, connect, disconnect, switchAccount, switchChain],
  );

  return (
    <MockWalletContext.Provider value={value}>{children}</MockWalletContext.Provider>
  );
}

export function useMockWallet(): MockWalletContextValue {
  const ctx = useContext(MockWalletContext);
  if (!ctx) {
    throw new Error("useMockWallet must be used within MockWalletProvider");
  }
  return ctx;
}
