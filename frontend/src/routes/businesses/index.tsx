import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ComponentType } from "react";
import { createClientOnlyFn } from "@tanstack/react-start";
import { pageMetadata } from "@/lib/page-metadata";

const loadBusinessContent = createClientOnlyFn(
  () => import("@/components/public-businesses.client"),
);

export const Route = createFileRoute("/businesses/")({
  head: () =>
    pageMetadata(
      "Public Business Profiles",
      "Browse public MoonCreditFi business profiles and approved financing proposals.",
    ),
  component: BusinessDirectory,
});

function BusinessDirectory() {
  const [Content, setContent] = useState<ComponentType | null>(null);
  useEffect(() => {
    let active = true;
    void loadBusinessContent()
      .then((module) => {
        if (active) setContent(() => module.PublicBusinessDirectoryContent);
      })
      .catch((error) => console.error("Could not load public business profiles.", error));
    return () => {
      active = false;
    };
  }, []);

  return Content ? <Content /> : <p aria-live="polite">Loading public business profiles…</p>;
}
