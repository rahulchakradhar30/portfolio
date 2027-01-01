"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { FestivalWish } from "@/app/lib/types";
import FestivalWishCard from "./FestivalWishCard";

function shouldDisplayWish(wish: FestivalWish): boolean {
  if (typeof window === "undefined") return false;
  if (wish.frequency === "always") return true;

  const key = `wish_seen_${wish.id}`;
  try {
    if (wish.frequency === "session") {
      return sessionStorage.getItem(key) !== "1";
    }
    if (wish.frequency === "once") {
      return localStorage.getItem(key) !== "1";
    }
    if (wish.frequency === "daily") {
      const today = new Date().toISOString().slice(0, 10);
      return localStorage.getItem(key) !== today;
    }
  } catch {
    return true;
  }
  return true;
}

function markWishSeen(wish: FestivalWish) {
  if (typeof window === "undefined") return;
  if (wish.frequency === "always") return;
  const key = `wish_seen_${wish.id}`;
  try {
    if (wish.frequency === "session") {
      sessionStorage.setItem(key, "1");
    } else if (wish.frequency === "once") {
      localStorage.setItem(key, "1");
    } else if (wish.frequency === "daily") {
      const today = new Date().toISOString().slice(0, 10);
      localStorage.setItem(key, today);
    }
  } catch {
    // ignore storage quota errors
  }
}

interface FestivalWishOverlayProps {
  /** Only display after bootstrap intro finishes */
  ready: boolean;
  /** Called whenever a full-screen/modal wish is actively blocking the portfolio */
  onBlockingChange?: (blocking: boolean) => void;
}

export default function FestivalWishOverlay({
  ready,
  onBlockingChange,
}: FestivalWishOverlayProps) {
  const [wishes, setWishes] = useState<FestivalWish[]>([]);
  const [fetched, setFetched] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);

  // Prefetch immediately during bootstrap so there is ZERO flash between intro and wish card
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch("/api/wishes", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        const active: FestivalWish[] = Array.isArray(json.wishes) ? json.wishes : [];
        const eligible = active.filter(shouldDisplayWish);
        if (!cancelled) {
          setWishes(eligible);
          setCurrentIndex(0);
        }
      } catch {
        // fail silently so portfolio never breaks
      } finally {
        if (!cancelled) setFetched(true);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeWish = wishes[currentIndex] || null;
  const visible = ready && fetched && !dismissed && activeWish !== null;

  // Notify IntroOverlay whether portfolio should stay tucked behind the wish card
  useEffect(() => {
    if (!onBlockingChange) return;
    if (!fetched) {
      // Wait briefly for prefetch during intro; don't block if already done
      onBlockingChange(!ready);
      return;
    }
    const isCorner = activeWish?.design === "corner";
    onBlockingChange(visible && !isCorner);
  }, [onBlockingChange, fetched, ready, visible, activeWish?.design]);

  const handleClose = useCallback(() => {
    wishes.forEach(markWishSeen);
    setDismissed(true);
  }, [wishes]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + wishes.length) % wishes.length);
  }, [wishes.length]);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % wishes.length);
  }, [wishes.length]);

  // ESC key closes overlay
  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
      if (wishes.length > 1 && e.key === "ArrowRight") handleNext();
      if (wishes.length > 1 && e.key === "ArrowLeft") handlePrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, handleClose, handleNext, handlePrev, wishes.length]);

  // Auto-close countdown for active wish
  const hasAutoClose = Boolean(
    visible && activeWish && activeWish.autoCloseSec && activeWish.autoCloseSec > 0
  );

  useEffect(() => {
    if (!hasAutoClose || !activeWish) return;

    const totalMs = activeWish.autoCloseSec * 1000;
    const start = Date.now();

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const remain = Math.max(0, 1 - elapsed / totalMs);
      setProgress(remain);
      if (elapsed >= totalMs) {
        window.clearInterval(timer);
        handleClose();
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [hasAutoClose, activeWish, handleClose]);

  if (!activeWish) return null;

  const isCorner = activeWish.design === "corner";
  const isTakeover = activeWish.design === "takeover";

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="festival-wish-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          role="dialog"
          aria-modal={!isCorner}
          aria-label={activeWish.title}
          className={[
            "fixed inset-0 z-[120] flex",
            isCorner
              ? "pointer-events-none items-end justify-center sm:justify-end p-3 sm:p-6"
              : isTakeover
              ? "items-stretch justify-stretch"
              : "items-center justify-center p-4 sm:p-6",
          ].join(" ")}
        >
          {/* Backdrop for modal/takeover designs */}
          {!isCorner && (
            <div
              onClick={handleClose}
              className={
                isTakeover
                  ? "absolute inset-0 bg-black/85"
                  : activeWish.design === "glass"
                  ? "absolute inset-0 bg-[#050A18]/65 backdrop-blur-md"
                  : "absolute inset-0 bg-[#101010]/55 backdrop-blur-[2px]"
              }
            />
          )}

          {/* Card */}
          <div
            className={[
              "relative z-10 flex w-full justify-center",
              isCorner ? "pointer-events-auto sm:w-auto sm:justify-end" : "",
              isTakeover ? "h-full w-full" : "",
            ].join(" ")}
          >
            <FestivalWishCard
              key={activeWish.id}
              wish={activeWish}
              onClose={handleClose}
              totalCount={wishes.length}
              currentIndex={currentIndex}
              onPrev={handlePrev}
              onNext={handleNext}
              autoCloseProgress={hasAutoClose ? (progress ?? 1) : null}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
