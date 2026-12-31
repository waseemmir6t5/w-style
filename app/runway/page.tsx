import type { Metadata } from "next";
import { RunwayExperience } from "@/components/runway/RunwayExperience";

export const metadata: Metadata = {
  title: "Try the Look",
  description:
    "Explore six W-Style outfit ideas, see each piece up close, and save a local styling shortlist.",
};

export default function RunwayPage() {
  return <RunwayExperience />;
}
