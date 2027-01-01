import { ImageResponse } from "next/og";
import serverFirebaseHelpers from "@/app/lib/firebaseServer";
import type { Project } from "@/app/lib/types";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ProjectOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let title = "Featured Case Study";
  let category = "PROJECT";
  let summary = "Explore architecture, outcomes, and engineering notes on rahulchakradhar.dev";

  try {
    const raw = (await serverFirebaseHelpers.getProjectById(id)) as Partial<Project> | null;
    if (raw) {
      title = raw.title || title;
      category = (raw.category || category).toUpperCase();
      const plain = String(raw.description || "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (plain) summary = plain.slice(0, 150) + (plain.length > 150 ? "..." : "");
    }
  } catch {
    // Graceful fallback if Firestore is unavailable during OG generation
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FFFFFF",
          backgroundImage:
            "linear-gradient(to right, rgba(16,16,16,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,16,16,0.06) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          padding: "56px 64px",
          border: "10px solid #101010",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
          }}
        >
          <div
            style={{
              backgroundColor: "#2457FF",
              border: "3px solid #101010",
              padding: "10px 20px",
              fontSize: 20,
              fontWeight: 900,
              color: "#FFFFFF",
              letterSpacing: "0.18em",
              boxShadow: "5px 5px 0 #101010",
            }}
          >
            {category}
          </div>
          <div
            style={{
              fontSize: 20,
              fontWeight: 900,
              color: "#101010",
              letterSpacing: "0.14em",
            }}
          >
            RAHULCHAKRADHAR.DEV
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: title.length > 34 ? 54 : 68,
              fontWeight: 900,
              lineHeight: 0.98,
              letterSpacing: "-0.04em",
              color: "#101010",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 600,
              color: "#101010",
              opacity: 0.76,
              lineHeight: 1.35,
            }}
          >
            {summary}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "4px solid #101010",
            paddingTop: 22,
          }}
        >
          <div
            style={{
              backgroundColor: "#FFD83D",
              border: "3px solid #101010",
              padding: "8px 18px",
              fontSize: 18,
              fontWeight: 900,
              letterSpacing: "0.16em",
              color: "#101010",
            }}
          >
            READ CASE STUDY
          </div>
          <div
            style={{
              fontSize: 18,
              fontWeight: 800,
              color: "#101010",
              opacity: 0.65,
            }}
          >
            RAHUL CHAKRADHAR PEREPOGU
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
