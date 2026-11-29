import { describe, expect, it } from "vitest";
import { getWalletSignInOrigin, PRODUCTION_APP_ORIGIN } from "@/lib/wallet-sign-in-origin";

describe("wallet sign-in origin", () => {
  it("uses the current local origin during development", () => {
    expect(getWalletSignInOrigin("http://localhost:8080/path", true, "")).toBe(
      "http://localhost:8080",
    );
  });

  it("keeps an authorized preview on its own deployment origin", () => {
    expect(
      getWalletSignInOrigin(
        "https://mooncreditfi1-git-feature-team.vercel.app/path",
        false,
        "preview",
      ),
    ).toBe("https://mooncreditfi1-git-feature-team.vercel.app");
  });

  it("pins production sign-in to the official app origin", () => {
    expect(
      getWalletSignInOrigin("https://mooncreditfi1-random.vercel.app/path", false, "production"),
    ).toBe(PRODUCTION_APP_ORIGIN);
  });
});
