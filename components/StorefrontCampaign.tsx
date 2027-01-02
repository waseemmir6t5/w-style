"use client";

import { useEffect, useState } from "react";

type CampaignResponse = {
  ok?: boolean;
  campaign?: {
    title: string;
    message: string;
    cta_label: string | null;
    cta_url: string | null;
  } | null;
  error?: string;
};

export function StorefrontCampaign() {
  const [campaign, setCampaign] = useState<CampaignResponse["campaign"]>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadCampaign() {
      try {
        const response = await fetch("/api/storefront-promo", {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = (await response.json()) as CampaignResponse;
        if (!response.ok || data.ok !== true) {
          throw new Error(data.error || "Could not load the current campaign.");
        }
        setCampaign(data.campaign ?? null);
      } catch (caught) {
        if (caught instanceof Error && caught.name !== "AbortError") {
          console.error("Homepage campaign could not be loaded:", caught);
          setError("Campaign content is temporarily unavailable.");
        }
      }
    }
    void loadCampaign();
    return () => controller.abort();
  }, []);

  if (error) {
    return <p role="status" className="container-store py-4 text-xs text-[var(--muted)]">{error}</p>;
  }
  if (!campaign) return null;

  const isExternal = campaign.cta_url?.startsWith("https://") ?? false;
  return (
    <section className="container-store py-5" aria-labelledby="storefront-campaign-title">
      <div className="border border-[var(--line)] bg-[var(--surface-elevated)] p-5 sm:p-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">W-Style campaign</p>
        <h2 id="storefront-campaign-title" className="mt-2 text-2xl font-semibold">{campaign.title}</h2>
        <p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-[var(--muted)]">{campaign.message}</p>
        {campaign.cta_label && campaign.cta_url && (
          <a
            href={campaign.cta_url}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className="btn-primary mt-5 inline-flex min-h-11 items-center justify-center px-5"
          >
            {campaign.cta_label}
          </a>
        )}
      </div>
    </section>
  );
}
