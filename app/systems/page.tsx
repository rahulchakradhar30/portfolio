import type { Metadata } from "next";
import { SITE_NAME } from "@/app/lib/seoSchemas";
import SystemsMapClient from "./SystemsMapClient";

export const metadata: Metadata = {
  title: `System Architecture | ${SITE_NAME}`,
  description:
    "Interactive architecture map showing how Theme 03, Next.js App Router, WebAuthn auth, Firestore, Groq AI, and procedural Web Audio fit together.",
};

export default function SystemsPage() {
  return <SystemsMapClient />;
}
