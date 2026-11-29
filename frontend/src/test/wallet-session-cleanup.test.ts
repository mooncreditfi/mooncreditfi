import { describe, expect, it, vi } from "vitest";
import { createWalletSessionCleanup } from "@/lib/wallet-session-cleanup";

describe("wallet session cleanup", () => {
  it("waits for the previous wallet session to clear before allowing a new sign-in", async () => {
    let finishSignOut: (() => void) | undefined;
    const signOut = vi.fn(
      () =>
        new Promise<{ error: null }>((resolve) => {
          finishSignOut = () => resolve({ error: null });
        }),
    );
    const cleanup = createWalletSessionCleanup(signOut);
    const clearing = cleanup.clear();
    const waiting = cleanup.waitForPendingCleanup();

    await Promise.resolve();
    expect(signOut).toHaveBeenCalledOnce();
    let finishedWaiting = false;
    void waiting.then(() => {
      finishedWaiting = true;
    });
    await Promise.resolve();
    expect(finishedWaiting).toBe(false);

    finishSignOut?.();
    await Promise.all([clearing, waiting]);
    expect(finishedWaiting).toBe(true);
  });

  it("surfaces failed cleanup so another wallet cannot sign in over a stale session", async () => {
    const cleanup = createWalletSessionCleanup(
      vi.fn().mockResolvedValue({ error: { message: "sign out failed" } }),
    );

    await expect(cleanup.clear()).rejects.toThrow("sign out failed");
    await expect(cleanup.waitForPendingCleanup()).rejects.toThrow("sign out failed");
  });
});
