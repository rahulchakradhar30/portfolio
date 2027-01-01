"use client";

import React, { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error boundary:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "#FFFFFF",
          color: "#101010",
          fontFamily: "system-ui, -apple-system, sans-serif",
          backgroundImage:
            "linear-gradient(to right, rgba(16,16,16,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,16,16,0.05) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 520,
            border: "3px solid #101010",
            backgroundColor: "#FFFFFF",
            padding: "32px",
            boxShadow: "10px 10px 0 #FF3535",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "2px solid #101010",
              paddingBottom: 14,
              marginBottom: 20,
            }}
          >
            <span
              style={{
                border: "2px solid #101010",
                backgroundColor: "#FFD83D",
                padding: "4px 10px",
                fontSize: 10,
                fontWeight: 900,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
              }}
            >
              CRITICAL PRESSURE
            </span>
            {error.digest && (
              <span style={{ fontSize: 10, fontFamily: "monospace", opacity: 0.6 }}>
                REF: {error.digest}
              </span>
            )}
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: 28,
              fontWeight: 900,
              letterSpacing: "-0.03em",
              textTransform: "uppercase",
            }}
          >
            Emergency Surface Reset
          </h1>
          <p
            style={{
              marginTop: 12,
              fontSize: 14,
              lineHeight: 1.6,
              opacity: 0.78,
            }}
          >
            A root-level error interrupted the page. Click below to restore the surface cleanly.
          </p>

          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: 24,
              border: "2px solid #101010",
              backgroundColor: "#101010",
              color: "#FFFFFF",
              padding: "12px 22px",
              fontSize: 12,
              fontWeight: 900,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              boxShadow: "4px 4px 0 #2457FF",
              cursor: "pointer",
            }}
          >
            Reload Surface
          </button>
        </div>
      </body>
    </html>
  );
}
