import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { CircleAlert, Loader2, LockKeyhole, Mail } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Workspace, WorkspaceTitle } from "@/components/workspace";
import { WalletConnectButton } from "@/components/wallet/wallet-connect";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getMoonCreditProfile } from "@/lib/account-profile";
import { pageMetadata } from "@/lib/page-metadata";

export const Route = createFileRoute("/auth")({
  head: () =>
    pageMetadata(
      "Account access",
      "Sign in to MoonCreditFi with email or a verified Solana wallet.",
    ),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    const profile = getMoonCreditProfile(data.user);
    if (!profile) throw redirect({ to: "/onboarding" });
    if (profile.roles.includes("entrepreneur")) {
      throw redirect({ to: "/entrepreneur", search: { view: "overview" } });
    }
    if (profile.roles.includes("investor")) {
      throw redirect({ to: "/dashboard", search: { view: "overview" } });
    }
    throw redirect({ to: "/onboarding" });
  },
  component: AccountAccess,
});

function AccountAccess() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading || !user) return;
    const profile = getMoonCreditProfile(user);
    if (!profile) {
      void navigate({ to: "/onboarding", replace: true });
      return;
    }
    void navigate({
      to: profile.roles.includes("entrepreneur") ? "/entrepreneur" : "/dashboard",
      search: { view: "overview" },
      replace: true,
    });
  }, [loading, navigate, user]);

  async function sendSignInLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: new URL("/auth", window.location.origin).toString(),
        },
      });
      if (error) throw error;
      setSentTo(normalizedEmail);
      toast.success("Check your email for a secure sign-in link.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send a sign-in link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Workspace>
      <WorkspaceTitle
        eyebrow="TRUST BEFORE CAPITAL"
        title="Account access"
        description="Sign in to your MoonCreditFi account. You can explore opportunities without an account or wallet."
      />
      <div className="workspace-empty workspace-auth-card">
        <div className="icon-tile">
          <Mail />
        </div>
        <h2>Continue with email</h2>
        {sentTo ? (
          <p role="status">
            A secure sign-in link was sent to <strong>{sentTo}</strong>. Open it on this device to
            continue. No wallet is needed.
          </p>
        ) : (
          <form className="workspace-auth-form" onSubmit={(event) => void sendSignInLink(event)}>
            <label>
              <span>Email address</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <Button type="submit" variant="gold" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <Mail />}
              {busy ? "Sending link…" : "Email me a sign-in link"}
            </Button>
          </form>
        )}
        <div className="auth-method-divider" aria-hidden="true">
          or
        </div>
        <div className="icon-tile">
          <LockKeyhole />
        </div>
        <h2>Sign in with a Solana wallet</h2>
        <p>
          Wallet sign-in verifies control of your wallet. Connecting a wallet for an on-chain action
          does not require signing in to an application account.
        </p>
        <WalletConnectButton buttonLabel="Sign in with wallet" inline />
      </div>
      <p className="risk-note">
        <CircleAlert />
        Email sign-in uses the existing Supabase Auth project. Wallet connection and application
        sign-in are separate; never share a recovery phrase or private key.
      </p>
    </Workspace>
  );
}
