export const PRODUCTION_APP_ORIGIN = "https://mooncreditfi1.vercel.app";

export function getWalletSignInOrigin(
  currentOrigin: string,
  isDevelopment: boolean,
  vercelEnvironment: string,
): string {
  if (isDevelopment || vercelEnvironment === "preview") {
    return new URL(currentOrigin).origin;
  }
  return PRODUCTION_APP_ORIGIN;
}
