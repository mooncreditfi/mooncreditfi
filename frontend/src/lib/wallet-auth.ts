import type { User } from "@supabase/supabase-js";

type WalletAuthUser = Pick<User, "app_metadata"> & {
  identities?:
    | {
        provider: string;
        identity_data?: Record<string, unknown> | null;
      }[]
    | null;
};

export function isWalletAuthSession(user: WalletAuthUser | null): boolean {
  const provider = user?.app_metadata["provider"];
  return provider === "web3" || provider === "solana";
}

export function isWalletAuthenticatedUser(
  user: WalletAuthUser | null,
  address: string | undefined,
): boolean {
  if (!user || !address || !isWalletAuthSession(user)) return false;

  const identity = user.identities?.find(
    (item) => item.provider === "web3" || item.provider === "solana",
  );
  const identityData = identity?.identity_data;
  const identityAddress = identityData?.["address"] ?? identityData?.["sub"];

  return typeof identityAddress === "string" && identityAddress === address;
}
