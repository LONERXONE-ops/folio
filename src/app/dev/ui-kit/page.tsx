import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { UiKitShowcase } from "@/components/dev/UiKitShowcase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "UI Kit (Dev Only)",
  robots: { index: false, follow: false },
};

export default function DevUiKitPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <UiKitShowcase />;
}
