import { supabase } from "@/integrations/supabase/client";

type SignOut = () => Promise<{ error: { message: string } | null }>;

export function createWalletSessionCleanup(signOut: SignOut) {
  let pendingCleanup: Promise<void> = Promise.resolve();
  let cleanupError: unknown;

  function clear() {
    const cleanup = pendingCleanup.then(async () => {
      const { error } = await signOut();
      if (error) throw error;
      cleanupError = undefined;
    });
    pendingCleanup = cleanup.catch((error: unknown) => {
      cleanupError = error;
    });
    return cleanup;
  }

  async function waitForPendingCleanup() {
    await pendingCleanup;
    if (cleanupError) throw cleanupError;
  }

  return { clear, waitForPendingCleanup };
}

const walletSessionCleanup = createWalletSessionCleanup(() => supabase.auth.signOut());

export const clearWalletAuthSession = walletSessionCleanup.clear;
export const waitForWalletAuthCleanup = walletSessionCleanup.waitForPendingCleanup;
