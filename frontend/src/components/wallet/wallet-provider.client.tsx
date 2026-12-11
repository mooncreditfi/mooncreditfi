import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare";
import {
  ConnectionProvider,
  WalletProvider as AdapterWalletProvider,
  useWallet,
} from "@solana/wallet-adapter-react";
import { supabase } from "@/integrations/supabase/client";
import { isWalletAuthSession, isWalletAuthenticatedUser } from "@/lib/wallet-auth";
import { clearWalletAuthSession } from "@/lib/wallet-session-cleanup";

export function WalletProviderClient({ children }: { children: ReactNode }) {
  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter({ network: WalletAdapterNetwork.Devnet }),
    ],
    [],
  );

  return (
    <ConnectionProvider endpoint="https://api.devnet.solana.com">
      <AdapterWalletProvider wallets={wallets} autoConnect={false}>
        <WalletSessionMonitor />
        {children}
      </AdapterWalletProvider>
    </ConnectionProvider>
  );
}

function WalletSessionMonitor() {
  const { publicKey } = useWallet();
  const lastAddress = useRef<string | null>(null);

  useEffect(() => {
    const address = publicKey?.toBase58() ?? null;
    const previous = lastAddress.current;
    lastAddress.current = address;
    if (previous !== address && (previous || address)) {
      void supabase.auth
        .getUser()
        .then(async ({ data, error }) => {
          if (error) throw error;
          if (
            isWalletAuthSession(data.user) &&
            !isWalletAuthenticatedUser(data.user, address ?? undefined)
          ) {
            await clearWalletAuthSession();
          }
        })
        .catch((error: unknown) => {
          console.error("Could not validate the previous wallet session.", error);
        });
    }
  }, [publicKey]);

  return null;
}
