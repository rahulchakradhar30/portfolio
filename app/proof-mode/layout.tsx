import type { Metadata } from "next";
import { SITE_NAME } from "@/app/lib/seoSchemas";

export const metadata: Metadata = {
  title: `Proof Mode | ${SITE_NAME}`,
  description:
    "Explore interactive architecture visualizers, system workflows, and engineering proofs built by Rahul Chakradhar.",
  openGraph: {
    title: `Proof Mode | ${SITE_NAME}`,
    description:
      "Interactive architecture visualizers, system workflows, and live engineering proofs.",
  },
  twitter: {
    title: `Proof Mode | ${SITE_NAME}`,
    description:
      "Interactive architecture visualizers, system workflows, and live engineering proofs.",
  },
};

export default function ProofModeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
