"use client";

import React, { useEffect, useState } from "react";

/**
 * Subtle scroll-reactive ocean depth lighting for Theme 03.
 * - Top surface (0–25%): crisp pure #FFFFFF + faint sunlit caustic rays.
 * - Mid-ocean (25–70%): ultra-light glacial aqua tint for depth perception.
 * - Abyss (70–100%): subtle cool slate mist framing bottom rocks, kelp & diver.
 */
export default function PopDepthAtmosphere() {
  const [depth, setDepth] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const ratio = Math.max(0, Math.min(1, window.scrollY / max));
      setDepth(ratio);
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const midOpacity = Math.max(0, Math.min(0.42, depth * 0.55));
  const deepOpacity = Math.max(0, Math.min(0.55, (depth - 0.35) * 0.85));
  const causticOpacity = Math.max(0, 1 - depth * 2.4) * 0.45;

  return (
    <>
      {/* Depth lighting tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[-1]"
        style={{
          background: `linear-gradient(180deg, rgba(226, 242, 255, ${midOpacity * 0.45}) 0%, rgba(214, 236, 255, ${midOpacity}) 52%, rgba(203, 220, 240, ${deepOpacity}) 100%)`,
          transition: "background 180ms linear",
        }}
      />

      {/* Sunlit caustic shafts descending softly at the ocean surface */}
      {causticOpacity > 0.01 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-[-1] h-[56vh] overflow-hidden"
          style={{ opacity: causticOpacity, transition: "opacity 240ms ease-out" }}
        >
          <div
            className="absolute -top-24 left-[8%] h-[140%] w-[24vw] -skew-x-[18deg]"
            style={{
              background:
                "linear-gradient(180deg, rgba(36, 87, 255, 0.14) 0%, rgba(18, 184, 134, 0.05) 45%, transparent 100%)",
            }}
          />
          <div
            className="absolute -top-24 left-[38%] h-[135%] w-[18vw] -skew-x-[14deg]"
            style={{
              background:
                "linear-gradient(180deg, rgba(255, 216, 61, 0.16) 0%, rgba(36, 87, 255, 0.05) 48%, transparent 100%)",
            }}
          />
          <div
            className="absolute -top-24 right-[10%] h-[130%] w-[22vw] -skew-x-[20deg]"
            style={{
              background:
                "linear-gradient(180deg, rgba(18, 184, 134, 0.12) 0%, rgba(36, 87, 255, 0.04) 50%, transparent 100%)",
            }}
          />
        </div>
      )}
    </>
  );
}
