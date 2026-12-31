import type { Metadata } from "next";
import { OutfitBuilder } from "@/components/OutfitBuilder";

export const metadata: Metadata = {
  title: "Outfit Builder",
  description: "Style an outfit with current W-Style catalog pieces.",
};

export default function OutfitBuilderPage() {
  return <OutfitBuilder />;
}
