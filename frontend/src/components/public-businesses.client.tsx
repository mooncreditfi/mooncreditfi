import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, CircleAlert } from "lucide-react";
import { Workspace, WorkspaceTitle } from "@/components/workspace";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { MOONCREDIT_USDC_MINT } from "@/lib/platform-capabilities";

type PublicBusiness = {
  id: string;
  name: string;
  description: string;
  category: string | null;
  country: string | null;
  city: string | null;
  verification_status: string;
  created_at: string;
  updated_at: string;
};

type PublicProposal = {
  id: string;
  business_id: string;
  title: string;
  summary: string;
  requested_amount: string;
  token_mint: string;
  entrepreneur_profit_share_bps: number;
  term_months: number | null;
  submitted_at: string | null;
};

function displayAmount(amount: string, tokenMint: string) {
  const token = tokenMint === MOONCREDIT_USDC_MINT ? "USDC" : `token ${tokenMint.slice(0, 6)}…`;
  return `${amount} ${token}`;
}

async function loadPublicBusinesses(): Promise<PublicBusiness[]> {
  const { data, error } = await supabase
    .from("public_business_profiles")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

async function loadApprovedProposals(businessIds: string[]): Promise<PublicProposal[]> {
  if (businessIds.length === 0) return [];
  const { data, error } = await supabase
    .from("public_funding_proposals")
    .select("*")
    .in("business_id", businessIds)
    .order("submitted_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

async function loadPublicDirectory() {
  const businesses = await loadPublicBusinesses();
  const proposals = await loadApprovedProposals(businesses.map((business) => business.id));
  return { businesses, proposals };
}

export function PublicBusinessDirectoryContent() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["public-businesses"],
    queryFn: loadPublicDirectory,
  });

  return (
    <Workspace>
      <WorkspaceTitle
        eyebrow="PUBLIC BUSINESS PROFILES"
        title="Businesses seeking capital"
        description="Read public business profiles and reviewed financing proposals without signing in or connecting a wallet."
      />
      {error ? (
        <div className="workspace-empty" role="alert">
          <h2>Public profiles could not be loaded</h2>
          <p>{error instanceof Error ? error.message : "Please try again."}</p>
        </div>
      ) : isLoading ? (
        <p aria-live="polite">Loading public business profiles…</p>
      ) : !data || data.businesses.length === 0 ? (
        <div className="workspace-empty">
          <h2>No public business profiles yet</h2>
          <p>Business owners can choose to publish a profile from their private workspace.</p>
        </div>
      ) : (
        <section className="onboarding-card">
          {data.businesses.map((business) => (
            <PublicBusinessCard
              key={business.id}
              business={business}
              proposals={data.proposals.filter((proposal) => proposal.business_id === business.id)}
            />
          ))}
        </section>
      )}
      <p className="risk-note">
        <CircleAlert />
        An approved proposal is not a guarantee of funding or return. Returns are not guaranteed and
        capital is at risk.
      </p>
    </Workspace>
  );
}

function PublicBusinessCard({
  business,
  proposals,
}: {
  business: PublicBusiness;
  proposals: PublicProposal[];
}) {
  return (
    <article className="proposal-record">
      <div className="workspace-section-heading">
        <h2>{business.name}</h2>
        <Link
          to="/businesses/$businessId"
          params={{ businessId: business.id }}
          aria-label={`View ${business.name} public profile`}
        >
          <ArrowUpRight aria-hidden="true" />
        </Link>
      </div>
      <p>{business.description || "No public description provided."}</p>
      <p>
        {[business.city, business.country].filter(Boolean).join(", ") || "Location not provided"} ·{" "}
        {business.category || "Category not provided"}
      </p>
      <span>Platform review status: {business.verification_status}</span>
      {proposals.map((proposal) => (
        <div className="public-proposal-summary" key={proposal.id}>
          <strong>{proposal.title}</strong>
          <span>
            Target: {displayAmount(proposal.requested_amount, proposal.token_mint)} · Investor
            profit share: {(10_000 - proposal.entrepreneur_profit_share_bps) / 100}%
            {proposal.term_months ? ` · ${proposal.term_months}-month term` : ""}
          </span>
        </div>
      ))}
    </article>
  );
}

export function PublicBusinessProfileContent({ businessId }: { businessId: string }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["public-business-profile", businessId],
    queryFn: async () => {
      const { data: business, error: businessError } = await supabase
        .from("public_business_profiles")
        .select("*")
        .eq("id", businessId)
        .maybeSingle();
      if (businessError) throw businessError;
      if (!business) return null;
      const proposals = await loadApprovedProposals([business.id]);
      return { business, proposals };
    },
  });

  return (
    <Workspace>
      <WorkspaceTitle
        eyebrow="PUBLIC BUSINESS PROFILE"
        title={data?.business.name ?? "Business profile"}
        description="Public profile and approved financing proposals."
      />
      <Button asChild variant="quiet">
        <Link to="/businesses">
          <ArrowLeft aria-hidden="true" />
          All businesses
        </Link>
      </Button>
      {error ? (
        <div className="workspace-empty" role="alert">
          <h2>Profile could not be loaded</h2>
          <p>{error instanceof Error ? error.message : "Please try again."}</p>
        </div>
      ) : isLoading ? (
        <p aria-live="polite">Loading public business profile…</p>
      ) : !data ? (
        <div className="workspace-empty">
          <h2>Profile not found</h2>
          <p>This business profile is private or no longer available.</p>
        </div>
      ) : (
        <>
          <section className="onboarding-card public-business-profile">
            <p>{data.business.description || "No public description provided."}</p>
            <p>
              {[data.business.city, data.business.country].filter(Boolean).join(", ") ||
                "Location not provided"}{" "}
              · {data.business.category || "Category not provided"}
            </p>
            <p>Platform review status: {data.business.verification_status}</p>
            <h2>Approved financing proposals</h2>
            {data.proposals.length === 0 ? (
              <p>No approved proposals are currently public for this business.</p>
            ) : (
              data.proposals.map((proposal) => (
                <article className="proposal-record" key={proposal.id}>
                  <h3>{proposal.title}</h3>
                  <p>{proposal.summary || "No public proposal summary provided."}</p>
                  <p>
                    Funding target: {displayAmount(proposal.requested_amount, proposal.token_mint)}
                  </p>
                  <p>
                    Investor profit share: {(10_000 - proposal.entrepreneur_profit_share_bps) / 100}
                    %
                  </p>
                  <p>
                    Duration:{" "}
                    {proposal.term_months ? `${proposal.term_months} months` : "Not specified"}
                  </p>
                </article>
              ))
            )}
          </section>
          <p className="risk-note">
            <CircleAlert />
            Proposal terms are not a promise of funding or profit. MoonCreditFi does not guarantee
            returns; capital is at risk.
          </p>
        </>
      )}
    </Workspace>
  );
}
