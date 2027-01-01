"use client";

import React, { useMemo } from "react";
import { motion, type TargetAndTransition } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import type { FestivalWish, WishAnimation, WishParticleType } from "@/app/lib/types";

interface ParticleConfig {
  id: number;
  left: string;
  top: string;
  size: number;
  delay: number;
  duration: number;
  color: string;
  driftX: number;
  driftY: number;
  rotate: number;
}

function getParticlePalette(type: WishParticleType, accent: string, accent2: string): string[] {
  switch (type) {
    case "sparks":
      return [accent, "#FFF3B0", "#FF9F1C", accent2];
    case "confetti":
      return [accent, accent2, "#FF2E63", "#22C55E", "#38BDF8"];
    case "petals":
      return ["#F472B6", "#FB7185", "#FCD34D", accent];
    case "snow":
      return ["#FFFFFF", "#E0F2FE", "#BAE6FD"];
    case "stars":
      return [accent, "#FEF08A", "#FFFFFF", accent2];
    case "hearts":
      return ["#E11D48", "#FB7185", "#FDA4AF", accent];
    case "tricolor":
      return ["#FF9933", "#FFFFFF", "#138808"];
    default:
      return [];
  }
}

function deterministic(seed: number): number {
  const x = Math.sin(seed * 999.13) * 10000;
  return x - Math.floor(x);
}

export function WishParticles({
  type,
  accent,
  accentSecondary,
  count = 22,
}: {
  type: WishParticleType;
  accent: string;
  accentSecondary: string;
  count?: number;
}) {
  const particles = useMemo<ParticleConfig[]>(() => {
    if (type === "none") return [];
    const palette = getParticlePalette(type, accent, accentSecondary);
    if (!palette.length) return [];

    return Array.from({ length: count }, (_, i) => {
      const r1 = deterministic(i + 1);
      const r2 = deterministic(i + 17);
      const r3 = deterministic(i + 31);
      const r4 = deterministic(i + 47);
      return {
        id: i,
        left: `${Math.round(r1 * 96 + 2)}%`,
        top: type === "snow" || type === "petals" ? `-${Math.round(r2 * 18)}%` : `${Math.round(r2 * 92)}%`,
        size: type === "snow" ? 5 + r3 * 6 : type === "confetti" ? 7 + r3 * 6 : 6 + r3 * 7,
        delay: r4 * 1.8,
        duration: type === "snow" ? 5.2 + r1 * 3.5 : 3.2 + r2 * 2.8,
        color: palette[i % palette.length],
        driftX: (r3 - 0.5) * 90,
        driftY: type === "snow" || type === "petals" ? 420 + r4 * 180 : -65 - r4 * 90,
        rotate: (r1 - 0.5) * 320,
      };
    });
  }, [type, accent, accentSecondary, count]);

  if (type === "none" || particles.length === 0) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {particles.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.4, rotate: 0 }}
          animate={{
            opacity: [0, 0.95, 0.85, 0],
            x: [0, p.driftX * 0.5, p.driftX],
            y: [0, p.driftY * 0.5, p.driftY],
            scale: [0.4, 1.05, 0.8],
            rotate: [0, p.rotate],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeOut",
          }}
          style={{
            position: "absolute",
            left: p.left,
            top: p.top,
            width: p.size,
            height:
              type === "confetti" || type === "tricolor"
                ? p.size * 0.55
                : type === "petals"
                ? p.size * 1.25
                : p.size,
            backgroundColor: p.color,
            borderRadius:
              type === "snow" || type === "sparks" || type === "stars"
                ? "9999px"
                : type === "petals"
                ? "70% 10% 70% 10%"
                : type === "hearts"
                ? "50% 50% 0 50%"
                : "2px",
            boxShadow:
              type === "sparks" || type === "stars"
                ? `0 0 10px ${p.color}`
                : undefined,
          }}
        />
      ))}
    </div>
  );
}

function getCardMotion(animation: WishAnimation): {
  initial: TargetAndTransition;
  animate: TargetAndTransition;
  exit: TargetAndTransition;
  transition: Record<string, unknown>;
} {
  switch (animation) {
    case "unfold":
      return {
        initial: { opacity: 0, rotateX: -72, scale: 0.9, y: 20 },
        animate: { opacity: 1, rotateX: 0, scale: 1, y: 0 },
        exit: { opacity: 0, rotateX: 48, scale: 0.92, y: 12 },
        transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
      };
    case "wave":
      return {
        initial: { opacity: 0, clipPath: "inset(0 100% 0 0)", scale: 0.98 },
        animate: { opacity: 1, clipPath: "inset(0 0% 0 0)", scale: 1 },
        exit: { opacity: 0, clipPath: "inset(0 0 0 100%)", scale: 0.98 },
        transition: { duration: 0.62, ease: [0.22, 1, 0.36, 1] },
      };
    case "float":
      return {
        initial: { opacity: 0, y: 38, scale: 0.95 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 24, scale: 0.96 },
        transition: { duration: 0.58, ease: [0.16, 1, 0.3, 1] },
      };
    case "burst":
      return {
        initial: { opacity: 0, scale: 0.72, y: 24 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.85, y: 16 },
        transition: { type: "spring", stiffness: 280, damping: 20, mass: 0.8 },
      };
    case "slam":
    default:
      return {
        initial: { opacity: 0, scale: 1.12, rotate: -2.2, y: -18 },
        animate: { opacity: 1, scale: 1, rotate: 0, y: 0 },
        exit: { opacity: 0, scale: 0.94, rotate: 1.5, y: 18 },
        transition: { type: "spring", stiffness: 320, damping: 22, mass: 0.75 },
      };
  }
}

function getAspectClass(aspect: FestivalWish["imageAspect"]): string {
  switch (aspect) {
    case "4:3":
      return "aspect-[4/3]";
    case "1:1":
      return "aspect-square";
    case "4:5":
      return "aspect-[4/5]";
    case "16:9":
    default:
      return "aspect-video";
  }
}

export interface FestivalWishCardProps {
  wish: FestivalWish;
  onClose?: () => void;
  totalCount?: number;
  currentIndex?: number;
  onPrev?: () => void;
  onNext?: () => void;
  autoCloseProgress?: number | null; // 0..1
  /** Used inside Admin preview to force compact mobile sizing */
  previewDevice?: "mobile" | "desktop";
}

export default function FestivalWishCard({
  wish,
  onClose,
  totalCount = 1,
  currentIndex = 0,
  onPrev,
  onNext,
  autoCloseProgress = null,
  previewDevice,
}: FestivalWishCardProps) {
  const isPop = wish.design === "popart";
  const isGlass = wish.design === "glass";
  const isTakeover = wish.design === "takeover";
  const isCorner = wish.design === "corner";

  const hasImage = Boolean(wish.imageUrl) && (wish.mode === "image" || wish.mode === "text_image");
  const isImageOnly = wish.mode === "image" && hasImage;
  const motionSpec = getCardMotion(wish.animation);

  const isPreviewMobile = previewDevice === "mobile";
  const isPreviewDesktop = previewDevice === "desktop";

  // Split headline for word-by-word animated reveal
  const words = (wish.headline || "").trim().split(/\s+/).filter(Boolean);

  const cardSurfaceStyle: React.CSSProperties = isPop
    ? {
        backgroundColor: wish.colors.surface || "#FFFFFF",
        color: wish.colors.text || "#101010",
        border: "2.5px solid #101010",
        boxShadow: `8px 8px 0px ${wish.colors.accent || "#FFD83D"}`,
      }
    : isGlass
    ? {
        background: `linear-gradient(145deg, ${wish.colors.surface || "#1E1438"}E8, ${wish.colors.bg || "#120B24"}F2)`,
        color: wish.colors.text || "#FFFFFF",
        border: `1.5px solid ${wish.colors.accent || "#FFB703"}66`,
        boxShadow: `0 24px 64px -12px ${wish.colors.accent || "#FFB703"}40, inset 0 1px 0 rgba(255,255,255,0.2)`,
        backdropFilter: "blur(18px)",
      }
    : isTakeover
    ? {
        backgroundColor: wish.colors.bg || "#0B1220",
        color: wish.colors.text === "#101010" ? "#FFFFFF" : wish.colors.text || "#FFFFFF",
      }
    : {
        backgroundColor: wish.colors.surface || "#FFFFFF",
        color: wish.colors.text || "#101010",
        border: "2px solid #101010",
        boxShadow: `6px 6px 0px ${wish.colors.accent || "#FFD83D"}`,
      };

  const widthClass = isTakeover
    ? "w-full h-full min-h-[420px] flex flex-col justify-center"
    : isCorner
    ? isPreviewMobile
      ? "w-full max-w-[330px]"
      : "w-full max-w-[360px]"
    : isImageOnly
    ? isPreviewMobile
      ? "w-full max-w-[340px]"
      : "w-full max-w-[560px]"
    : isPreviewMobile
    ? "w-full max-w-[340px]"
    : isPreviewDesktop
    ? "w-full max-w-[780px]"
    : wish.mode === "text_image"
    ? "w-full max-w-[92vw] sm:max-w-[520px] md:max-w-3xl lg:max-w-4xl"
    : "w-full max-w-[92vw] sm:max-w-[540px] md:max-w-2xl";

  const splitLayout =
    wish.mode === "text_image" &&
    hasImage &&
    !isCorner &&
    !isPreviewMobile &&
    (isPreviewDesktop ? true : undefined);

  const renderCloseBtn = (floating = false) => (
    <button
      type="button"
      onClick={onClose}
      aria-label="Close festival wish"
      className={[
        "inline-flex items-center justify-center transition-transform active:scale-90 cursor-pointer shrink-0",
        floating ? "absolute top-3 right-3 z-30" : "",
        isPop || isCorner
          ? "h-9 w-9 border-2 border-[#101010] bg-[#FFFFFF] text-[#101010] shadow-[3px_3px_0_#101010] hover:bg-[#FFD83D]"
          : "h-9 w-9 rounded-full border border-white/30 bg-black/45 text-white backdrop-blur-md hover:bg-black/70",
      ].join(" ")}
    >
      <X className="h-4 w-4 stroke-[2.5]" />
    </button>
  );

  const renderCarouselNav = () => {
    if (totalCount <= 1) return null;
    return (
      <div className="flex items-center gap-2 mt-4">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Previous wish"
          className={
            isPop || isCorner
              ? "h-8 w-8 inline-flex items-center justify-center border-2 border-[#101010] bg-white text-[#101010] hover:bg-[#FFD83D] cursor-pointer"
              : "h-8 w-8 inline-flex items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          }
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-1.5">
          {Array.from({ length: totalCount }).map((_, idx) => (
            <span
              key={idx}
              className="h-2 rounded-full transition-all"
              style={{
                width: idx === currentIndex ? 20 : 8,
                backgroundColor:
                  idx === currentIndex
                    ? wish.colors.accent
                    : isPop || isCorner
                    ? "rgba(16,16,16,0.22)"
                    : "rgba(255,255,255,0.3)",
              }}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={onNext}
          aria-label="Next wish"
          className={
            isPop || isCorner
              ? "h-8 w-8 inline-flex items-center justify-center border-2 border-[#101010] bg-white text-[#101010] hover:bg-[#FFD83D] cursor-pointer"
              : "h-8 w-8 inline-flex items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          }
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <span className="ml-auto text-[11px] font-bold uppercase tracking-[0.14em] opacity-70">
          {currentIndex + 1} / {totalCount}
        </span>
      </div>
    );
  };

  return (
    <motion.div
      initial={motionSpec.initial}
      animate={motionSpec.animate}
      exit={motionSpec.exit}
      transition={motionSpec.transition}
      style={{
        ...cardSurfaceStyle,
        transformPerspective: wish.animation === "unfold" ? 1200 : undefined,
      }}
      className={[
        "relative overflow-hidden",
        isGlass ? "rounded-2xl" : isTakeover ? "rounded-none" : "rounded-none",
        !isTakeover ? "max-h-[85dvh] overflow-y-auto" : "",
        widthClass,
      ].join(" ")}
    >
      {/* Subtle halftone dot layer for Pop Art / Corner */}
      {(isPop || isCorner) && (
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: "radial-gradient(#101010 1.2px, transparent 1.2px)",
            backgroundSize: "14px 14px",
          }}
        />
      )}

      {/* Radial glow aura for Festive Glass / Takeover */}
      {(isGlass || isTakeover) && (
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-3xl opacity-35"
          style={{ backgroundColor: wish.colors.accent }}
        />
      )}
      {(isGlass || isTakeover) && (
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full blur-3xl opacity-25"
          style={{ backgroundColor: wish.colors.accentSecondary }}
        />
      )}

      {/* Particles inside card/stage */}
      {(wish.animation === "burst" || isTakeover || isGlass) && (
        <WishParticles
          type={wish.particleType}
          accent={wish.colors.accent}
          accentSecondary={wish.colors.accentSecondary}
          count={isTakeover ? 34 : isCorner ? 12 : 18}
        />
      )}

      {/* Auto-close progress bar */}
      {autoCloseProgress !== null && autoCloseProgress >= 0 && (
        <div className="absolute top-0 left-0 right-0 h-1 z-30 bg-black/15">
          <div
            className="h-full transition-[width] duration-150 ease-linear"
            style={{
              width: `${Math.max(0, Math.min(100, autoCloseProgress * 100))}%`,
              backgroundColor: wish.colors.accent,
            }}
          />
        </div>
      )}

      {/* Gentle continuous float wrapper when animation === 'float' */}
      <motion.div
        animate={wish.animation === "float" ? { y: [0, -5, 0] } : undefined}
        transition={
          wish.animation === "float"
            ? { duration: 4.2, repeat: Infinity, ease: "easeInOut" }
            : undefined
        }
        className="relative z-10 w-full"
      >
        {/* MODE: ONLY IMAGE */}
        {isImageOnly ? (
          <div className="relative w-full">
            {renderCloseBtn(true)}
            <div className={`w-full overflow-hidden bg-black/10 ${getAspectClass(wish.imageAspect)}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={wish.imageUrl}
                alt={wish.imageAlt || wish.title}
                className="h-full w-full object-cover"
              />
            </div>
            {(wish.headline || wish.ctaLabel || totalCount > 1) && (
              <div
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                style={{
                  backgroundColor: isPop ? "#101010" : "rgba(0,0,0,0.68)",
                  color: "#FFFFFF",
                }}
              >
                <span className="text-xs font-black uppercase tracking-[0.14em] truncate">
                  {wish.headline || wish.title}
                </span>
                {wish.ctaLabel && wish.ctaUrl && (
                  <a
                    href={wish.ctaUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.12em]"
                    style={{
                      backgroundColor: wish.colors.accent,
                      color: "#101010",
                    }}
                  >
                    {wish.ctaLabel}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
            {totalCount > 1 && <div className="px-4 pb-3">{renderCarouselNav()}</div>}
          </div>
        ) : (
          /* MODE: TEXT ONLY or TEXT + IMAGE */
          <div
            className={
              splitLayout === true
                ? "grid grid-cols-12 items-stretch"
                : wish.mode === "text_image" && hasImage && !isCorner && !isPreviewMobile
                ? "grid grid-cols-1 md:grid-cols-12 items-stretch"
                : "flex flex-col"
            }
          >
            {hasImage && (
              <div
                className={[
                  "relative overflow-hidden bg-black/10 shrink-0",
                  splitLayout === true
                    ? "col-span-5 min-h-[260px]"
                    : wish.mode === "text_image" && !isCorner && !isPreviewMobile
                    ? "md:col-span-5 aspect-[16/10] md:aspect-auto md:min-h-[280px]"
                    : getAspectClass(wish.imageAspect),
                  isPop || isCorner ? "border-b-2 md:border-b-0 md:border-r-2 border-[#101010]" : "",
                ].join(" ")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={wish.imageUrl}
                  alt={wish.imageAlt || wish.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div
              className={[
                "flex flex-col justify-between",
                hasImage && splitLayout === true
                  ? "col-span-7 p-7"
                  : hasImage && !isCorner && !isPreviewMobile
                  ? "md:col-span-7 p-5 sm:p-7 md:p-9"
                  : isTakeover
                  ? "mx-auto w-full max-w-3xl p-7 sm:p-12 text-center items-center"
                  : isCorner
                  ? "p-4 sm:p-5"
                  : "p-6 sm:p-8 md:p-10",
              ].join(" ")}
            >
              <div className="w-full">
                {/* Header bar with badge + close button */}
                <div
                  className={[
                    "flex items-start gap-3 mb-4",
                    isTakeover ? "w-full justify-center" : "justify-between",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "inline-flex items-center px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.2em]",
                      isPop || isCorner
                        ? "border-2 border-[#101010] shadow-[2px_2px_0_#101010]"
                        : "rounded-full border border-white/25",
                    ].join(" ")}
                    style={{
                      backgroundColor: wish.colors.accent,
                      color: "#101010",
                    }}
                  >
                    {wish.badgeText || wish.title || "FESTIVAL WISH"}
                  </span>
                  {onClose && !isTakeover && renderCloseBtn(false)}
                </div>

                {/* Animated word-by-word headline */}
                {wish.headline && (
                  <h2
                    className={[
                      "font-black tracking-[-0.03em] leading-[1.06] mb-3",
                      isPop || isCorner ? "uppercase" : "",
                      isTakeover
                        ? "text-3xl sm:text-5xl md:text-6xl"
                        : isCorner
                        ? "text-xl sm:text-2xl"
                        : "text-2xl sm:text-4xl",
                    ].join(" ")}
                  >
                    {words.map((word, idx) => (
                      <motion.span
                        key={`${word}-${idx}`}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: 0.08 + idx * 0.07,
                          duration: 0.42,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="inline-block mr-[0.28em]"
                      >
                        {word}
                      </motion.span>
                    ))}
                  </h2>
                )}

                {/* Accent divider */}
                <div
                  className={[
                    "h-1 mb-4",
                    isTakeover ? "w-20 mx-auto" : "w-14",
                  ].join(" ")}
                  style={{
                    backgroundColor: wish.colors.accentSecondary || wish.colors.accent,
                  }}
                />

                {/* Message body */}
                {wish.message && (
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25, duration: 0.45 }}
                    className={[
                      "whitespace-pre-line leading-relaxed opacity-90",
                      isCorner
                        ? "text-xs sm:text-sm"
                        : isTakeover
                        ? "text-sm sm:text-lg max-w-xl mx-auto"
                        : "text-sm sm:text-base",
                    ].join(" ")}
                  >
                    {wish.message}
                  </motion.p>
                )}
              </div>

              {/* Footer: signature + optional CTA + carousel nav */}
              <div className={isTakeover ? "mt-8 w-full max-w-md" : "mt-6 w-full"}>
                <div
                  className={[
                    "flex gap-3",
                    isTakeover
                      ? "flex-col items-center justify-center gap-5"
                      : "flex-wrap items-center justify-between",
                  ].join(" ")}
                >
                  {wish.signature && (
                    <span className="text-xs font-bold uppercase tracking-[0.14em] opacity-75">
                      {wish.signature}
                    </span>
                  )}

                  {wish.ctaLabel && wish.ctaUrl ? (
                    <a
                      href={wish.ctaUrl}
                      onClick={onClose}
                      className={[
                        "inline-flex items-center gap-1.5 px-4 py-2 text-xs font-black uppercase tracking-[0.15em] transition-transform active:scale-95",
                        isPop || isCorner
                          ? "border-2 border-[#101010] shadow-[3px_3px_0_#101010]"
                          : "rounded-full",
                      ].join(" ")}
                      style={{
                        backgroundColor: wish.colors.accent,
                        color: "#101010",
                      }}
                    >
                      {wish.ctaLabel}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  ) : isTakeover && onClose ? (
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex items-center gap-2 px-6 py-3 text-xs font-black uppercase tracking-[0.18em] rounded-full cursor-pointer transition-transform active:scale-95"
                      style={{
                        backgroundColor: wish.colors.accent,
                        color: "#101010",
                      }}
                    >
                      Enter Portfolio
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>

                {renderCarouselNav()}
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
