"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface Ripple {
  id: number;
  x: number;
  y: number;
}

/**
 * Ultra-light expanding water-ripple ink ring wherever a visitor clicks in Theme 03.
 * Pure GPU transform + opacity, pointer-events-none, auto-cleaned after 600ms.
 */
export default function PopWaterRipple() {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  useEffect(() => {
    let counter = 0;
    const onPointerDown = (e: PointerEvent) => {
      const id = ++counter;
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 620);
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[95] overflow-hidden"
    >
      <AnimatePresence>
        {ripples.map((r) => (
          <React.Fragment key={r.id}>
            <motion.span
              initial={{ scale: 0.2, opacity: 0.75 }}
              animate={{ scale: 2.6, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: "fixed",
                left: r.x - 18,
                top: r.y - 18,
                width: 36,
                height: 36,
                borderRadius: "9999px",
                border: "2px solid #2457FF",
              }}
            />
            <motion.span
              initial={{ scale: 0.15, opacity: 0.55 }}
              animate={{ scale: 1.75, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.42, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: "fixed",
                left: r.x - 18,
                top: r.y - 18,
                width: 36,
                height: 36,
                borderRadius: "9999px",
                border: "1.5px solid #101010",
              }}
            />
          </React.Fragment>
        ))}
      </AnimatePresence>
    </div>
  );
}
