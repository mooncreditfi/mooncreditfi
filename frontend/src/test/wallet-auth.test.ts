import { describe, expect, it } from "vitest";
import { isWalletAuthSession, isWalletAuthenticatedUser } from "@/lib/wallet-auth";

describe("wallet authentication identity", () => {
  const address = "Ge2UZkH7nEixWuM8YU7WSa4SjHYuKyEjrk5yRYfwVCAb";

  it("does not treat an application email session as wallet authentication", () => {
    const user = { app_metadata: { provider: "email" }, identities: [] };
    expect(isWalletAuthSession(user)).toBe(false);
    expect(isWalletAuthenticatedUser(user, address)).toBe(false);
  });

  it("recognizes a verified wallet session only for its matching connected wallet", () => {
    const user = {
      app_metadata: { provider: "web3" },
      identities: [{ provider: "web3", identity_data: { address } }],
    };

    expect(isWalletAuthSession(user)).toBe(true);
    expect(isWalletAuthenticatedUser(user, address)).toBe(true);
    expect(isWalletAuthenticatedUser(user, "different-wallet")).toBe(false);
  });

  it("does not consider an unconnected wallet authenticated", () => {
    expect(
      isWalletAuthenticatedUser(
        {
          app_metadata: { provider: "web3" },
          identities: [{ provider: "web3", identity_data: { address } }],
        },
        undefined,
      ),
    ).toBe(false);
  });
});
