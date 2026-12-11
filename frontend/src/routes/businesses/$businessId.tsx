import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ComponentType } from "react";
import { createClientOnlyFn } from "@tanstack/react-start";
import { pageMetadata } from "@/lib/page-metadata";

const loadBusinessContent = createClientOnlyFn(
  () => import("@/components/public-businesses.client"),
);

export const Route = createFileRoute("/businesses/$businessId")({
  head: () =>
    pageMetadata(
      "Business Profile",
      "Read a public MoonCreditFi business profile and its approved proposals.",
    ),
  component: BusinessProfile,
});

function BusinessProfile() {
  const { businessId } = Route.useParams();
  const [Content, setContent] = useState<ComponentType<{ businessId: string }> | null>(null);
  useEffect(() => {
    let active = true;
    void loadBusinessContent()
      .then((module) => {
        if (active) setContent(() => module.PublicBusinessProfileContent);
      })
      .catch((error) => console.error("Could not load the public business profile.", error));
    return () => {
      active = false;
    };
  }, []);

  return Content ? <Content businessId={businessId} /> : <p aria-live="polite">Loading profile…</p>;
}
