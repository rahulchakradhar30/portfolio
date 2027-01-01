"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import PaperBackground from "./PaperBackground";
import { usePortfolioContent } from "./PortfolioContentProvider";
import { getActiveThemeMode } from "@/app/lib/themeResolver";
import PopAntigravityCanvas from "./theme3/PopAntigravityCanvas";
import PopDepthAtmosphere from "./theme3/PopDepthAtmosphere";
import PopOceanBackdrop from "./theme3/PopOceanBackdrop";
import PopOceanAudio from "./theme3/PopOceanAudio";
import PopWaterRipple from "./theme3/PopWaterRipple";
import PopMermaidTour from "./theme3/PopMermaidTour";
import "./theme3/popart-global.css";

export default function ThemeBackground() {
  const pathname = usePathname() || "";
  const { content } = usePortfolioContent();
  const themeMode = getActiveThemeMode(content?.themeConfig);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.themeMode = themeMode;
  }, [themeMode]);

  // Keep Admin completely static and fast — skip ocean/canvas background behind it
  if (pathname.startsWith("/admin")) {
    return null;
  }

  if (themeMode === "popart") {
    return (
      <>
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[-1] pointer-events-none bg-[#FFFFFF]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(16, 16, 16, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(16, 16, 16, 0.045) 1px, transparent 1px)",
            backgroundSize: "96px 96px",
          }}
        />
        <PopDepthAtmosphere />
        <PopOceanBackdrop />
        <PopAntigravityCanvas />
        <PopWaterRipple />
        <PopOceanAudio />
        <PopMermaidTour />
      </>
    );
  }

  return <PaperBackground />;
}
