import type { Metadata } from "next";
import { VirtualTryOnExperience } from "@/components/runway/VirtualTryOnExperience";

export const metadata: Metadata = {
  title: "Runway Outfit Builder",
  description:
    "Build a W-Style look and view selected catalog product photos together in an animated studio.",
};

export default function RunwayPage() {
  return <VirtualTryOnExperience />;
}
